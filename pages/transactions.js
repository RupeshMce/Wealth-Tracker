(function () {
  const fields = async () => {
    const accounts = await WealthOS.db.all("accounts");
    const brokerTypes = ["Stock Broker", "Trading Account", "Demat", "Broker"];
    const accountOptions = accounts
      .slice()
      .sort((a, b) => Number(brokerTypes.includes(b.type)) - Number(brokerTypes.includes(a.type)) || String(a.name).localeCompare(String(b.name)))
      .map(a => ({ label: `${a.name} (${a.type}${a.institution ? ` - ${a.institution}` : ""})`, value: a.id }));
    return [
      { name: "type", label: "Type", type: "select", required: true, options: ["Buy", "Sell", "SIP", "Lump sum", "Redemption", "Income", "Expense", "Dividend", "Interest"].map(v => ({ label: v, value: v })) },
      { name: "assetClass", label: "Asset Class", type: "select", required: true, options: ["Cash", "Stock", "Mutual Fund", "Bond", "Vehicle", "Property", "Insurance"].map(v => ({ label: v, value: v })) },
      { name: "accountId", label: "Brokerage / Account", type: "select", required: true, options: accountOptions },
      { name: "date", label: "Date", type: "date", required: true, value: WealthOS.format.today() },
      { name: "symbol", label: "Symbol / Scheme", type: "text" },
      { name: "exchange", label: "Exchange", type: "select", options: ["NSE", "BSE"].map(v => ({ label: v, value: v })) },
      { name: "name", label: "Name", type: "text" },
      { name: "sector", label: "Sector", type: "text" },
      { name: "quantity", label: "Quantity / Units", type: "number", step: "0.0001" },
      { name: "price", label: "Price / NAV", type: "number", step: "0.01" },
      { name: "currentPrice", label: "Current Price / NAV", type: "number", step: "0.01" },
      { name: "charges", label: "Charges / Brokerage / Tax", type: "number", step: "0.01" },
      { name: "amount", label: "Amount", type: "number", step: "0.01" },
      { name: "category", label: "Category", type: "text" },
      { name: "notes", label: "Notes", type: "textarea" }
    ];
  };

  async function render() {
    const rows = (await WealthOS.db.all("transactions")).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const accounts = Object.fromEntries((await WealthOS.db.all("accounts")).map(a => [a.id, a]));
    return `
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div class="flex gap-2">
          <input id="txnSearch" class="field w-72" placeholder="Filter transactions">
          <select id="txnType" class="field w-44"><option value="">All types</option>${["Buy", "Sell", "SIP", "Income", "Expense", "Dividend", "Interest"].map(t => `<option>${t}</option>`).join("")}</select>
        </div>
        <button class="primary-btn" data-action="add-transaction">Add Transaction</button>
      </div>
      <div id="txnTable">${transactionTable(rows, accounts)}</div>`;
  }

  function transactionTable(rows, accounts) {
    return WealthOS.ui.table({
      rows,
      empty: "No transactions yet. Add buys, sells, income, expenses, dividends, SIPs, and redemptions.",
      columns: [
        { label: "Date", key: "date" },
        { label: "Type", key: "type", render: r => `<span class="font-semibold">${r.type}</span><br><small class="text-slate-500">${r.assetClass}</small>` },
        { label: "Asset", key: "symbol", render: r => r.symbol || r.name || r.scheme || r.category || "-" },
        { label: "Brokerage / Account", render: r => {
          const account = accounts[r.accountId];
          return account ? `<b>${account.name}</b><br><small class="text-slate-500">${account.type}${account.institution ? ` - ${account.institution}` : ""}</small>` : "-";
        } },
        { label: "Qty", key: "quantity", render: r => WealthOS.format.number(r.quantity) },
        { label: "Price", key: "price", render: r => WealthOS.format.money(r.price) },
        { label: "Amount", key: "amount", render: r => `<b>${WealthOS.format.money(r.amount)}</b>` }
      ],
      actions: r => `<button class="danger-btn" data-delete-txn="${r.id}">Delete</button>`
    });
  }

  async function afterRender() {
    document.querySelector("[data-action='add-transaction']").addEventListener("click", async () => {
      WealthOS.ui.openModal("Add Transaction", await fields(), WealthOS.portfolio.saveTransaction);
    });
    wireDeletes();
    const apply = async () => {
      const all = await WealthOS.db.all("transactions");
      const accounts = Object.fromEntries((await WealthOS.db.all("accounts")).map(a => [a.id, a]));
      const q = document.getElementById("txnSearch").value.toLowerCase();
      const type = document.getElementById("txnType").value;
      const rows = all.filter(r => (!type || r.type === type) && JSON.stringify(r).toLowerCase().includes(q));
      document.getElementById("txnTable").innerHTML = transactionTable(rows, accounts);
      wireDeletes();
    };
    document.getElementById("txnSearch").addEventListener("input", apply);
    document.getElementById("txnType").addEventListener("change", apply);
  }

  function wireDeletes() {
    document.querySelectorAll("[data-delete-txn]").forEach(btn => btn.addEventListener("click", async () => {
      if (await WealthOS.ui.confirmDanger("Delete this transaction? Holdings already created by this transaction are not reversed automatically.")) {
        await WealthOS.db.remove("transactions", btn.dataset.deleteTxn);
        WealthOS.ui.toast("Transaction deleted", "success");
        WealthOS.app.refresh();
      }
    }));
  }

  window.WealthOS.pages = window.WealthOS.pages || {};
  window.WealthOS.pages.transactions = { title: "Transactions", subtitle: "A single ledger mapped to accounts and assets.", render, afterRender };
})();
