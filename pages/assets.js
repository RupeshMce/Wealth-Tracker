(function () {
  const configs = {
    stocks: {
      title: "Stocks", subtitle: "Holdings, trades, dividends, FIFO-ready transaction history.", table: "stocks",
      fields: accountFields([
        { name: "symbol", label: "Symbol", required: true },
        { name: "exchange", label: "Exchange", type: "select", options: ["NSE", "BSE"].map(v => ({ label: v, value: v })) },
        { name: "name", label: "Stock Name", required: true },
        { name: "sector", label: "Sector" },
        { name: "quantity", label: "Quantity", type: "number", step: "0.0001" },
        { name: "avgPrice", label: "Average Price", type: "number", step: "0.01" },
        { name: "currentPrice", label: "Manual / Current Price", type: "number", step: "0.01" }
      ]),
      columns: [
        { label: "Stock", render: r => `<b>${r.symbol}</b><br><small class="text-slate-500">${r.name} - ${r.exchange || "NSE"}</small>` },
        { label: "Sector", key: "sector" },
        { label: "Qty", render: r => WealthOS.format.number(r.quantity) },
        { label: "Avg", render: r => WealthOS.format.money(r.avgPrice) },
        { label: "Current", render: r => `<b>${WealthOS.format.money(r.currentPrice)}</b><br><small class="text-slate-500">${r.priceSource || "manual"}${r.lastPriceFetchedAt ? ` - ${new Date(r.lastPriceFetchedAt).toLocaleString()}` : ""}</small>` },
        { label: "Value", render: r => WealthOS.format.money(Number(r.quantity) * Number(r.currentPrice)) },
        { label: "P&L", render: r => {
          const p = WealthOS.portfolio.stockPnL(r);
          return `<span class="${p.pnl >= 0 ? "text-emerald-600" : "text-red-600"}">${WealthOS.format.money(p.pnl)} (${WealthOS.format.pct(p.pnlPct)})</span>`;
        }}
      ]
    },
    mutualFunds: {
      title: "Mutual Funds", subtitle: "SIP, lump sum, redemption, folio and XIRR tracking.", table: "mutualFunds",
      fields: accountFields([{ name: "amc", label: "AMC" }, { name: "scheme", label: "Scheme", required: true, wide: true }, { name: "folio", label: "Folio" }, { name: "units", label: "Units", type: "number", step: "0.0001" }, { name: "avgNav", label: "Average NAV", type: "number", step: "0.01" }, { name: "currentNav", label: "Current NAV", type: "number", step: "0.01" }]),
      columns: [{ label: "Scheme", render: r => `<b>${r.scheme}</b><br><small class="text-slate-500">${r.amc} - ${r.folio || "No folio"}</small>` }, { label: "Units", render: r => WealthOS.format.number(r.units) }, { label: "Avg NAV", render: r => WealthOS.format.money(r.avgNav) }, { label: "Current Value", render: r => WealthOS.format.money(Number(r.units) * Number(r.currentNav)) }]
    },
    bonds: {
      title: "Bonds & FD", subtitle: "Government bonds, corporate bonds, RBI bonds, FD and RD.", table: "bonds",
      fields: accountFields([{ name: "type", label: "Type", type: "select", options: ["Government Bond", "Corporate Bond", "RBI Bond", "FD", "RD"].map(v => ({ label: v, value: v })) }, { name: "issuer", label: "Issuer", required: true }, { name: "couponRate", label: "Coupon Rate", type: "number", step: "0.01" }, { name: "interestPayout", label: "Interest Payout" }, { name: "maturityDate", label: "Maturity Date", type: "date" }, { name: "currentValue", label: "Current Value", type: "number", step: "0.01" }]),
      columns: [{ label: "Issuer", render: r => `<b>${r.issuer}</b><br><small class="text-slate-500">${r.type}</small>` }, { label: "Coupon", render: r => WealthOS.format.pct(r.couponRate) }, { label: "Maturity", key: "maturityDate" }, { label: "Value", render: r => WealthOS.format.money(r.currentValue) }]
    },
    accounts: {
      title: "Accounts & Brokers", subtitle: "Banks, cash accounts, demat accounts, trading accounts, brokers and mutual fund folios.", table: "accounts",
      fields: [
        { name: "type", label: "Type", type: "select", options: ["Bank", "Cash", "Stock Broker", "Trading Account", "Demat", "Mutual Fund Folio"].map(v => ({ label: v, value: v })) },
        { name: "name", label: "Display Name", required: true },
        { name: "institution", label: "Bank / Broker / AMC" },
        { name: "accountNumber", label: "Masked Account No" },
        { name: "clientId", label: "Client ID / UCC" },
        { name: "dpId", label: "DP ID" },
        { name: "brokerCode", label: "Broker Code" },
        { name: "currency", label: "Currency", value: "INR" },
        { name: "openingBalance", label: "Opening Balance", type: "number", step: "0.01" },
        { name: "currentBalance", label: "Current Balance", type: "number", step: "0.01" },
        { name: "notes", label: "Notes", type: "textarea" }
      ],
      columns: [
        { label: "Account / Broker", render: r => `<b>${r.name}</b><br><small class="text-slate-500">${r.institution || ""}</small>` },
        { label: "Type", key: "type" },
        { label: "Client / DP", render: r => [r.clientId, r.dpId].filter(Boolean).join(" / ") || "-" },
        { label: "Currency", key: "currency" },
        { label: "Balance", render: r => WealthOS.format.money(r.currentBalance) }
      ]
    },
    properties: {
      title: "Real Estate", subtitle: "Land, apartments, houses and rental properties.", table: "properties",
      fields: [{ name: "type", label: "Type", type: "select", options: ["Land", "Apartment", "House", "Rental Property"].map(v => ({ label: v, value: v })) }, { name: "name", label: "Property Name", required: true }, { name: "location", label: "Location" }, { name: "purchasePrice", label: "Purchase Price", type: "number", step: "0.01" }, { name: "currentValue", label: "Current Value", type: "number", step: "0.01" }, { name: "rentalIncome", label: "Rental Income", type: "number", step: "0.01" }, { name: "maintenance", label: "Maintenance", type: "number", step: "0.01" }, { name: "emi", label: "EMI", type: "number", step: "0.01" }],
      columns: [{ label: "Property", render: r => `<b>${r.name}</b><br><small class="text-slate-500">${r.location}</small>` }, { label: "Type", key: "type" }, { label: "Current Value", render: r => WealthOS.format.money(r.currentValue) }, { label: "Rental", render: r => WealthOS.format.money(r.rentalIncome) }, { label: "EMI", render: r => WealthOS.format.money(r.emi) }]
    },
    insurance: {
      title: "Insurance", subtitle: "Health, term, bike and car insurance renewals.", table: "insurance",
      fields: [
        { name: "type", label: "Type", type: "select", options: ["Health", "Term", "Bike", "Car", "Life", "Travel", "Other"].map(v => ({ label: v, value: v })) },
        { name: "insuredName", label: "Insured Person Name", required: true },
        { name: "relation", label: "Relation", type: "select", options: ["Self", "Spouse", "Father", "Mother", "Son", "Daughter", "Sibling", "Other"].map(v => ({ label: v, value: v })) },
        { name: "provider", label: "Provider" },
        { name: "policyNumber", label: "Policy Number", required: true },
        { name: "premium", label: "Premium", type: "number", step: "0.01" },
        { name: "premiumDate", label: "Premium Paid Date", type: "date" },
        { name: "dueDate", label: "Renewal / Expiry Date", type: "date" },
        { name: "coverage", label: "Coverage", type: "number", step: "0.01" },
        { name: "nominee", label: "Nominee" }
      ],
      columns: [
        { label: "Policy", render: r => `<b>${r.policyNumber}</b><br><small class="text-slate-500">${r.provider || ""}</small>` },
        { label: "Insured", render: r => `<b>${r.insuredName || "-"}</b><br><small class="text-slate-500">${r.relation || ""}</small>` },
        { label: "Type", key: "type" },
        { label: "Premium", render: r => WealthOS.format.money(r.premium) },
        { label: "Renewal", render: r => renewalBadge(r.dueDate) },
        { label: "Coverage", render: r => WealthOS.format.money(r.coverage) }
      ]
    },
    vehicles: {
      title: "Vehicles", subtitle: "Fuel, insurance, service, repairs, accessories and EMI.", table: "vehicles",
      fields: [{ name: "type", label: "Type", type: "select", options: ["Car", "Bike", "Scooter", "Other"].map(v => ({ label: v, value: v })) }, { name: "name", label: "Vehicle Name", required: true }, { name: "registration", label: "Registration" }, { name: "currentValue", label: "Current Value", type: "number", step: "0.01" }],
      columns: [{ label: "Vehicle", render: r => `<b>${r.name}</b><br><small class="text-slate-500">${r.registration || ""}</small>` }, { label: "Type", key: "type" }, { label: "Value", render: r => WealthOS.format.money(r.currentValue) }]
    },
    gold: {
      title: "Gold", subtitle: "Track physical gold, digital gold, coins, bars and jewellery by grams and price.", table: "gold",
      fields: [
        { name: "type", label: "Type", type: "select", options: ["Jewellery", "Coin", "Bar", "Digital Gold", "SGB", "Other"].map(v => ({ label: v, value: v })) },
        { name: "itemName", label: "Item Name", required: true },
        { name: "grams", label: "Grams", type: "number", step: "0.001", required: true },
        { name: "buyPricePerGram", label: "Buy Price / Gram", type: "number", step: "0.01", required: true },
        { name: "currentPricePerGram", label: "Current Price / Gram", type: "number", step: "0.01", required: true },
        { name: "purchaseDate", label: "Purchase Date", type: "date" },
        { name: "location", label: "Storage / Locker / Platform" },
        { name: "notes", label: "Notes", type: "textarea" }
      ],
      columns: [
        { label: "Gold", render: r => `<b>${r.itemName}</b><br><small class="text-slate-500">${r.type || ""} - ${r.location || ""}</small>` },
        { label: "Grams", render: r => WealthOS.format.number(r.grams, 3) },
        { label: "Buy / g", render: r => WealthOS.format.money(r.buyPricePerGram) },
        { label: "Current / g", render: r => WealthOS.format.money(r.currentPricePerGram) },
        { label: "Value", render: r => WealthOS.format.money(Number(r.grams || 0) * Number(r.currentPricePerGram || 0)) },
        { label: "P&L", render: r => {
          const cost = Number(r.grams || 0) * Number(r.buyPricePerGram || 0);
          const value = Number(r.grams || 0) * Number(r.currentPricePerGram || 0);
          const pnl = value - cost;
          const pct = cost ? pnl / cost * 100 : 0;
          return `<span class="${pnl >= 0 ? "text-emerald-600" : "text-red-600"}">${WealthOS.format.money(pnl)} (${WealthOS.format.pct(pct)})</span>`;
        }}
      ]
    }
  };

  function accountFields(base) {
    return async function () {
      const accounts = await WealthOS.db.all("accounts");
      return base.concat([{ name: "accountId", label: "Brokerage / Account", type: "select", options: accountOptions(accounts) }]);
    };
  }

  function accountOptions(accounts) {
    const brokerTypes = ["Stock Broker", "Trading Account", "Demat", "Broker"];
    return accounts
      .slice()
      .sort((a, b) => Number(brokerTypes.includes(b.type)) - Number(brokerTypes.includes(a.type)) || String(a.name).localeCompare(String(b.name)))
      .map(a => ({ label: `${a.name} (${a.type}${a.institution ? ` - ${a.institution}` : ""})`, value: a.id }));
  }

  function renewalBadge(date) {
    if (!date) return "-";
    const days = Math.ceil((new Date(date) - new Date()) / 86400000);
    const tone = days < 0 ? "text-red-600" : days <= 30 ? "text-amber-600" : "";
    const label = days < 0 ? `${Math.abs(days)} days overdue` : `${days} days left`;
    return `<span class="${tone}"><b>${date}</b><br><small>${label}</small></span>`;
  }

  function makePage(key) {
    const config = configs[key];
    return {
      title: config.title,
      subtitle: config.subtitle,
      async render() {
        const rows = await WealthOS.db.all(config.table);
        const extra = key === "vehicles" ? await vehicleExpensesPanel() : "";
        const stockActions = key === "stocks" ? `<button class="secondary-btn" data-refresh-prices>Refresh Prices</button>` : "";
        return `<div class="mb-4 flex flex-wrap items-center justify-between gap-3">
          <input class="field w-80" id="assetSearch" placeholder="Search ${config.title.toLowerCase()}">
          <div class="flex flex-wrap gap-2">${stockActions}<button class="primary-btn" data-add-record>Add ${config.title === "Accounts & Brokers" ? "Account / Broker" : config.title}</button></div>
        </div><div id="assetTable">${renderTable(config, rows)}</div>${extra}`;
      },
      async afterRender() {
        document.querySelector("[data-add-record]").addEventListener("click", async () => {
          WealthOS.ui.openModal(`Add ${config.title}`, typeof config.fields === "function" ? await config.fields() : config.fields, data => WealthOS.db.add(config.table, data));
        });
        wireTable(config);
        if (key === "stocks") wireStockRefresh();
        if (key === "vehicles") wireVehicleExpenses();
        document.getElementById("assetSearch").addEventListener("input", async event => {
          const q = event.target.value.toLowerCase();
          const rows = (await WealthOS.db.all(config.table)).filter(r => JSON.stringify(r).toLowerCase().includes(q));
          document.getElementById("assetTable").innerHTML = renderTable(config, rows);
          wireTable(config);
        });
      }
    };
  }

  function renderTable(config, rows) {
    return WealthOS.ui.table({
      rows,
      empty: `No ${config.title.toLowerCase()} records yet.`,
      columns: config.columns,
      actions: r => `<button class="secondary-btn" data-edit="${r.id}">Edit</button> <button class="danger-btn" data-delete="${r.id}">Delete</button>`
    });
  }

  function wireTable(config) {
    document.querySelectorAll("[data-edit]").forEach(btn => btn.addEventListener("click", async () => {
      const record = await WealthOS.db.get(config.table, btn.dataset.edit);
      WealthOS.ui.openModal(`Edit ${config.title}`, typeof config.fields === "function" ? await config.fields() : config.fields, data => WealthOS.db.update(config.table, record.id, data), record);
    }));
    document.querySelectorAll("[data-delete]").forEach(btn => btn.addEventListener("click", async () => {
      if (await WealthOS.ui.confirmDanger("Delete this record?")) {
        await WealthOS.db.remove(config.table, btn.dataset.delete);
        WealthOS.ui.toast("Deleted", "success");
        WealthOS.app.refresh();
      }
    }));
  }

  function wireStockRefresh() {
    document.querySelector("[data-refresh-prices]")?.addEventListener("click", async event => {
      const button = event.currentTarget;
      button.disabled = true;
      button.textContent = "Refreshing...";
      try {
        const stocks = await WealthOS.db.all("stocks");
        const result = await WealthOS.marketData.refreshIndianStockPrices(stocks);
        WealthOS.ui.toast(result.message, result.updated ? "success" : "warn");
        WealthOS.app.refresh();
      } catch (error) {
        console.error(error);
        WealthOS.ui.toast("Could not refresh prices. Manual prices are unchanged.", "error");
      } finally {
        button.disabled = false;
        button.textContent = "Refresh Prices";
      }
    });
  }

  async function vehicleExpensesPanel() {
    const [vehicles, expenses] = await Promise.all([WealthOS.db.all("vehicles"), WealthOS.db.all("expenses")]);
    const byMonth = WealthOS.math.groupBy(expenses, e => WealthOS.format.monthKey(e.date));
    const monthRows = Object.keys(byMonth).sort().reverse().slice(0, 6).map(month => ({ label: month, value: WealthOS.math.sum(byMonth[month], "amount") }));
    return `<div class="mt-5 grid gap-5 xl:grid-cols-[1.1fr_.9fr]">
      ${WealthOS.ui.panel("Vehicle Expenses", `
        <div class="mb-3 flex justify-end"><button class="primary-btn" data-add-expense>Add Expense</button></div>
        ${WealthOS.ui.table({
          rows: expenses.sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 20),
          empty: "No vehicle expenses yet.",
          columns: [
            { label: "Date", key: "date" },
            { label: "Vehicle", render: r => vehicles.find(v => v.id === r.vehicleId)?.name || "-" },
            { label: "Category", key: "category" },
            { label: "Amount", render: r => WealthOS.format.money(r.amount) },
            { label: "Notes", key: "notes" }
          ],
          actions: r => `<button class="danger-btn" data-delete-expense="${r.id}">Delete</button>`
        })}
      `)}
      ${WealthOS.ui.panel("Fuel & Maintenance Analytics", monthRows.length ? `<div class="space-y-3">${monthRows.map(r => `<div><div class="mb-1 flex justify-between text-sm"><span>${r.label}</span><b>${WealthOS.format.money(r.value)}</b></div><div class="progress-track"><div class="progress-bar" style="width:${Math.min(100, r.value / Math.max(1, Math.max(...monthRows.map(m => m.value))) * 100)}%"></div></div></div>`).join("")}</div>` : WealthOS.ui.emptyState("Expense analytics will appear after you add fuel, insurance, service, repair, accessory or EMI entries."))}
    </div>`;
  }

  async function wireVehicleExpenses() {
    document.querySelector("[data-add-expense]")?.addEventListener("click", async () => {
      const [vehicles, accounts] = await Promise.all([WealthOS.db.all("vehicles"), WealthOS.db.all("accounts")]);
      WealthOS.ui.openModal("Add Vehicle Expense", [
        { name: "vehicleId", label: "Vehicle", type: "select", required: true, options: vehicles.map(v => ({ label: v.name, value: v.id })) },
        { name: "accountId", label: "Paid From", type: "select", options: accounts.map(a => ({ label: a.name, value: a.id })) },
        { name: "date", label: "Date", type: "date", required: true, value: WealthOS.format.today() },
        { name: "category", label: "Category", type: "select", required: true, options: ["Fuel", "Insurance", "Service", "Repairs", "Accessories", "EMI"].map(v => ({ label: v, value: v })) },
        { name: "amount", label: "Amount", type: "number", step: "0.01", required: true },
        { name: "notes", label: "Notes", type: "textarea" }
      ], data => WealthOS.db.add("expenses", data));
    });
    document.querySelectorAll("[data-delete-expense]").forEach(btn => btn.addEventListener("click", async () => {
      if (await WealthOS.ui.confirmDanger("Delete this vehicle expense?")) {
        await WealthOS.db.remove("expenses", btn.dataset.deleteExpense);
        WealthOS.ui.toast("Expense deleted", "success");
        WealthOS.app.refresh();
      }
    }));
  }

  window.WealthOS.pages = window.WealthOS.pages || {};
  Object.keys(configs).forEach(key => { WealthOS.pages[key] = makePage(key); });
})();
