(function () {
  const { sum, groupBy, xirr } = WealthOS.math;

  async function snapshot() {
    const [accounts, stocks, mutualFunds, bonds, transactions, dividends, interests, properties, insurance, vehicles, gold, expenses, loans, goals] = await Promise.all([
      WealthOS.db.all("accounts"),
      WealthOS.db.all("stocks"),
      WealthOS.db.all("mutualFunds"),
      WealthOS.db.all("bonds"),
      WealthOS.db.all("transactions"),
      WealthOS.db.all("dividends"),
      WealthOS.db.all("interests"),
      WealthOS.db.all("properties"),
      WealthOS.db.all("insurance"),
      WealthOS.db.all("vehicles"),
      WealthOS.db.all("gold"),
      WealthOS.db.all("expenses"),
      WealthOS.db.all("loans"),
      WealthOS.db.all("goals")
    ]);

    const stockValue = sum(stocks, s => Number(s.quantity) * Number(s.currentPrice));
    const stockCost = sum(stocks, s => Number(s.quantity) * Number(s.avgPrice));
    const mfValue = sum(mutualFunds, f => Number(f.units) * Number(f.currentNav));
    const mfCost = sum(mutualFunds, f => Number(f.units) * Number(f.avgNav));
    const bondValue = sum(bonds, "currentValue");
    const cashValue = sum(accounts.filter(a => a.type === "Bank" || a.type === "Cash"), "currentBalance");
    const propertyValue = sum(properties, "currentValue");
    const vehicleValue = sum(vehicles, "currentValue");
    const goldValue = sum(gold, item => Number(item.grams || 0) * Number(item.currentPricePerGram || 0));
    const goldCost = sum(gold, item => Number(item.grams || 0) * Number(item.buyPricePerGram || 0));
    const loansGiven = sum(loans.filter(loan => loan.direction === "Given"), "outstanding");
    const loansTaken = sum(loans.filter(loan => loan.direction === "Taken"), "outstanding");
    const investment = stockCost + mfCost + bondValue + propertyValue + vehicleValue + goldCost;
    const currentValue = stockValue + mfValue + bondValue + cashValue + propertyValue + vehicleValue + goldValue + loansGiven - loansTaken;
    const profitLoss = currentValue - investment - cashValue;
    const thisMonth = WealthOS.format.monthKey();
    const monthlyIncome = sum(transactions.filter(t => t.type === "Income" && WealthOS.format.monthKey(t.date) === thisMonth), "amount") + sum(dividends.filter(d => WealthOS.format.monthKey(d.date) === thisMonth), "amount") + sum(interests.filter(i => WealthOS.format.monthKey(i.date) === thisMonth), "amount");
    const monthlyExpense = sum(transactions.filter(t => t.type === "Expense" && WealthOS.format.monthKey(t.date) === thisMonth), "amount") + sum(expenses.filter(e => WealthOS.format.monthKey(e.date) === thisMonth), "amount");

    const allocation = [
      { label: "Stocks", value: stockValue },
      { label: "Mutual Funds", value: mfValue },
      { label: "Bonds & FD", value: bondValue },
      { label: "Cash", value: cashValue },
      { label: "Real Estate", value: propertyValue },
      { label: "Vehicles", value: vehicleValue },
      { label: "Gold", value: goldValue },
      { label: "Loans Given", value: loansGiven },
      { label: "Loans Taken", value: loansTaken ? -loansTaken : 0 }
    ].filter(item => item.value > 0);

    const sectorGroups = groupBy(stocks, "sector");
    const sectorAllocation = Object.keys(sectorGroups).map(label => ({
      label,
      value: sum(sectorGroups[label], s => Number(s.quantity) * Number(s.currentPrice))
    }));

    const monthlyTrend = buildMonthlyTrend(transactions, expenses, dividends, interests);
    const goalProgress = goals.map(goal => ({
      goal,
      percent: Math.min(100, Number(goal.currentAmount || 0) / Math.max(1, Number(goal.targetAmount || 0)) * 100)
    }));

    return { accounts, stocks, mutualFunds, bonds, transactions, dividends, interests, properties, insurance, vehicles, gold, expenses, loans, goals, stockValue, stockCost, mfValue, mfCost, bondValue, cashValue, propertyValue, vehicleValue, goldValue, goldCost, loansGiven, loansTaken, investment, currentValue, profitLoss, monthlyIncome, monthlyExpense, allocation, sectorAllocation, monthlyTrend, goalProgress };
  }

  function buildMonthlyTrend(transactions, expenses, dividends, interests) {
    const months = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push(d.toISOString().slice(0, 7));
    }
    return months.map(month => {
      const income = sum(transactions.filter(t => t.type === "Income" && WealthOS.format.monthKey(t.date) === month), "amount")
        + sum(dividends.filter(d => WealthOS.format.monthKey(d.date) === month), "amount")
        + sum(interests.filter(i => WealthOS.format.monthKey(i.date) === month), "amount");
      const expense = sum(transactions.filter(t => t.type === "Expense" && WealthOS.format.monthKey(t.date) === month), "amount")
        + sum(expenses.filter(e => WealthOS.format.monthKey(e.date) === month), "amount");
      return { month, income, expense, net: income - expense };
    });
  }

  async function saveTransaction(data) {
    const record = normalizeTransaction(data);
    const id = await WealthOS.db.add("transactions", record);
    await applyTransactionSideEffects(record);
    return id;
  }

  function normalizeTransaction(data) {
    const amount = Number(data.amount || (Number(data.quantity || 0) * Number(data.price || 0)) || 0) + Number(data.charges || 0);
    return Object.assign({}, data, {
      accountId: data.accountId ? Number(data.accountId) : null,
      assetId: data.assetId ? Number(data.assetId) : null,
      quantity: Number(data.quantity || 0),
      price: Number(data.price || 0),
      charges: Number(data.charges || 0),
      amount
    });
  }

  async function applyTransactionSideEffects(txn) {
    if (txn.assetClass === "Stock") await upsertStockFromTransaction(txn);
    if (txn.assetClass === "Mutual Fund") await upsertFundFromTransaction(txn);
    if (txn.accountId) {
      const account = await WealthOS.db.get("accounts", txn.accountId);
      if (account) {
        const sign = txn.type === "Income" || txn.type === "Sell" || txn.type === "Redemption" ? 1 : -1;
        await WealthOS.db.update("accounts", account.id, { currentBalance: Number(account.currentBalance || 0) + sign * Number(txn.amount || 0) });
      }
    }
  }

  async function upsertStockFromTransaction(txn) {
    const symbol = String(txn.symbol || "").toUpperCase();
    if (!symbol || !txn.quantity) return;
    const existing = (await WealthOS.db.db.stocks.where("symbol").equals(symbol).toArray())[0];
    const side = txn.type === "Sell" ? -1 : 1;
    if (!existing) {
      if (side < 0) return;
      await WealthOS.db.add("stocks", { symbol, name: txn.name || symbol, sector: txn.sector || "Unassigned", exchange: txn.exchange || "NSE", accountId: txn.accountId, quantity: txn.quantity, avgPrice: txn.price, currentPrice: txn.currentPrice || txn.price, priceSource: "manual" });
      return;
    }
    const oldQty = Number(existing.quantity || 0);
    const newQty = Math.max(0, oldQty + side * txn.quantity);
    const avgPrice = side > 0 && newQty ? ((oldQty * Number(existing.avgPrice || 0)) + (txn.quantity * txn.price)) / newQty : existing.avgPrice;
    await WealthOS.db.update("stocks", existing.id, { quantity: newQty, avgPrice, currentPrice: txn.currentPrice || existing.currentPrice || txn.price, sector: txn.sector || existing.sector, exchange: txn.exchange || existing.exchange || "NSE", accountId: txn.accountId || existing.accountId });
  }

  async function upsertFundFromTransaction(txn) {
    const scheme = txn.scheme || txn.symbol || "Mutual Fund";
    const existing = (await WealthOS.db.db.mutualFunds.where("scheme").equals(scheme).toArray())[0];
    const side = txn.type === "Redemption" ? -1 : 1;
    if (!existing) {
      if (side < 0) return;
      await WealthOS.db.add("mutualFunds", { scheme, amc: txn.amc || "AMC", folio: txn.folio || "", accountId: txn.accountId, units: txn.quantity, avgNav: txn.price, currentNav: txn.currentPrice || txn.price, goalId: txn.goalId ? Number(txn.goalId) : null });
      return;
    }
    const oldUnits = Number(existing.units || 0);
    const newUnits = Math.max(0, oldUnits + side * txn.quantity);
    const avgNav = side > 0 && newUnits ? ((oldUnits * Number(existing.avgNav || 0)) + (txn.quantity * txn.price)) / newUnits : existing.avgNav;
    await WealthOS.db.update("mutualFunds", existing.id, { units: newUnits, avgNav, currentNav: txn.currentPrice || existing.currentNav || txn.price, accountId: txn.accountId || existing.accountId });
  }

  function stockPnL(stock) {
    const cost = Number(stock.quantity || 0) * Number(stock.avgPrice || 0);
    const value = Number(stock.quantity || 0) * Number(stock.currentPrice || 0);
    return { cost, value, pnl: value - cost, pnlPct: cost ? (value - cost) / cost * 100 : 0 };
  }

  function fundXirr(fund, transactions) {
    const flows = transactions
      .filter(t => t.assetClass === "Mutual Fund" && (t.scheme === fund.scheme || t.assetId === fund.id))
      .map(t => ({ date: t.date, amount: t.type === "Redemption" ? Number(t.amount) : -Number(t.amount) }));
    flows.push({ date: WealthOS.format.today(), amount: Number(fund.units || 0) * Number(fund.currentNav || 0) });
    return xirr(flows);
  }

  window.WealthOS = window.WealthOS || {};
  window.WealthOS.portfolio = { snapshot, saveTransaction, stockPnL, fundXirr };
})();
