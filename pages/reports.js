(function () {
  async function render() {
    const snap = await WealthOS.portfolio.snapshot();
    return `<div class="grid gap-5 xl:grid-cols-[.8fr_1.2fr]">
      ${WealthOS.ui.panel("Export Center", `
        <div class="grid gap-3 sm:grid-cols-2">
          <button class="primary-btn" data-export="json">Full JSON Backup</button>
          <button class="secondary-btn" data-export="excel">Full Excel Backup</button>
          <button class="secondary-btn" data-export="ledger">Full Transaction Ledger CSV</button>
          <button class="secondary-btn" data-export="pdf">PDF Report</button>
        </div>
        <p class="mt-4 text-sm text-slate-600 dark:text-slate-300">Full JSON and Excel backups include every Wealth Tracker entry from day one across all tables. The transaction ledger CSV exports every transaction from first entry to latest with account details.</p>
        <label class="mt-5 block">
          <span class="label">Restore JSON backup</span>
          <input id="backupFile" class="field" type="file" accept="application/json,.json">
        </label>
        <p class="mt-3 text-sm text-amber-700 dark:text-amber-300">Restoring replaces local Wealth Tracker data. Export a fresh backup before importing another file.</p>
      `)}
      ${WealthOS.ui.panel("Report Summary", summary(snap))}
    </div>
    <div class="mt-5 grid gap-5 xl:grid-cols-2">
      ${WealthOS.ui.panel("Asset-wise Report", allocationTable(snap.allocation))}
      ${WealthOS.ui.panel("Account-wise Report", accountTable(snap.accounts))}
    </div>
    <div class="mt-5">
      ${WealthOS.ui.panel("Sector-wise Report", allocationTable(snap.sectorAllocation))}
    </div>`;
  }

  function summary(snap) {
    return `<dl class="grid gap-3 sm:grid-cols-2">
      ${row("Net worth", snap.currentValue)}
      ${row("Invested", snap.investment)}
      ${row("Current value", snap.currentValue)}
      ${row("Profit / loss", snap.profitLoss)}
      ${row("Monthly income", snap.monthlyIncome)}
      ${row("Monthly expense", snap.monthlyExpense)}
    </dl>`;
  }

  function row(label, value) {
    return `<div class="rounded-lg bg-slate-50 p-3 dark:bg-slate-900"><dt class="text-xs font-bold uppercase text-slate-500">${label}</dt><dd class="mt-1 text-lg font-bold">${WealthOS.format.money(value)}</dd></div>`;
  }

  function allocationTable(rows) {
    return WealthOS.ui.table({
      rows,
      empty: "No allocation data.",
      columns: [{ label: "Name", key: "label" }, { label: "Value", render: r => WealthOS.format.money(r.value) }],
      actions: () => ""
    });
  }

  function accountTable(rows) {
    return WealthOS.ui.table({
      rows,
      empty: "No accounts.",
      columns: [{ label: "Account", render: r => `<b>${r.name}</b><br><small class="text-slate-500">${r.institution || ""}</small>` }, { label: "Type", key: "type" }, { label: "Balance", render: r => WealthOS.format.money(r.currentBalance) }],
      actions: () => ""
    });
  }

  async function afterRender() {
    document.querySelector("[data-export='json']").addEventListener("click", () => safe(WealthOS.exports.exportJson));
    document.querySelector("[data-export='excel']").addEventListener("click", () => safe(WealthOS.exports.exportExcel));
    document.querySelector("[data-export='ledger']").addEventListener("click", () => safe(WealthOS.exports.exportTransactionLedgerCsv));
    document.querySelector("[data-export='pdf']").addEventListener("click", () => safe(WealthOS.exports.exportPdf));
    document.getElementById("backupFile").addEventListener("change", async event => {
      const file = event.target.files[0];
      if (!file) return;
      if (!await WealthOS.ui.confirmDanger("Restore this backup and replace current local data?")) return;
      await safe(async () => {
        await WealthOS.exports.importJsonFile(file);
        WealthOS.ui.toast("Backup restored", "success");
        WealthOS.app.navigate("dashboard");
      });
    });
  }

  async function safe(fn) {
    try { await fn(); }
    catch (error) { console.error(error); WealthOS.ui.toast(error.message || "Export failed", "error"); }
  }

  window.WealthOS.pages = window.WealthOS.pages || {};
  window.WealthOS.pages.reports = { title: "Reports", subtitle: "Monthly, yearly, asset, account and sector reports.", render, afterRender };
})();
