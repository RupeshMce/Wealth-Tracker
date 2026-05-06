(function () {
  function download(name, blob) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function exportJson() {
    const payload = await WealthOS.db.exportAll();
    const stamp = payload.exportedAt.replace(/[:.]/g, "-");
    await WealthOS.db.add("backups", { name: `wealth-tracker-full-backup-${stamp}.json`, size: JSON.stringify(payload).length });
    download(`wealth-tracker-full-backup-${stamp}.json`, new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
  }

  async function exportCsv(table) {
    const rows = sortRows(table, await WealthOS.db.all(table));
    const keys = Array.from(new Set(rows.flatMap(row => Object.keys(row))));
    const csv = [keys.join(","), ...rows.map(row => keys.map(key => JSON.stringify(row[key] ?? "")).join(","))].join("\n");
    download(`wealth-tracker-${table}.csv`, new Blob([csv], { type: "text/csv;charset=utf-8" }));
  }

  async function exportTransactionLedgerCsv() {
    const [transactions, accounts] = await Promise.all([
      WealthOS.db.all("transactions"),
      WealthOS.db.all("accounts")
    ]);
    const accountsById = Object.fromEntries(accounts.map(account => [account.id, account]));
    const rows = transactions
      .slice()
      .sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")) || Number(a.id || 0) - Number(b.id || 0))
      .map(txn => {
        const account = accountsById[txn.accountId] || {};
        return {
          id: txn.id,
          date: txn.date,
          type: txn.type,
          assetClass: txn.assetClass,
          accountId: txn.accountId,
          accountName: account.name || "",
          accountType: account.type || "",
          institution: account.institution || "",
          clientId: account.clientId || "",
          dpId: account.dpId || "",
          brokerCode: account.brokerCode || "",
          assetId: txn.assetId || "",
          symbol: txn.symbol || "",
          exchange: txn.exchange || "",
          name: txn.name || "",
          scheme: txn.scheme || "",
          sector: txn.sector || "",
          category: txn.category || "",
          quantity: txn.quantity || 0,
          price: txn.price || 0,
          currentPrice: txn.currentPrice || 0,
          charges: txn.charges || 0,
          amount: txn.amount || 0,
          notes: txn.notes || "",
          createdAt: txn.createdAt || "",
          updatedAt: txn.updatedAt || ""
        };
      });
    const headers = ["id", "date", "type", "assetClass", "accountId", "accountName", "accountType", "institution", "clientId", "dpId", "brokerCode", "assetId", "symbol", "exchange", "name", "scheme", "sector", "category", "quantity", "price", "currentPrice", "charges", "amount", "notes", "createdAt", "updatedAt"];
    const csv = [headers.join(","), ...rows.map(row => headers.map(key => JSON.stringify(row[key] ?? "")).join(","))].join("\n");
    download(`wealth-tracker-full-transaction-ledger-${WealthOS.format.today()}.csv`, new Blob([csv], { type: "text/csv;charset=utf-8" }));
  }

  async function exportExcel() {
    if (!window.XLSX) throw new Error("SheetJS is required for Excel export.");
    const payload = await WealthOS.db.exportAll();
    const workbook = XLSX.utils.book_new();
    Object.keys(payload.data).forEach(table => {
      XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(sortRows(table, payload.data[table])), table.slice(0, 31));
    });
    XLSX.writeFile(workbook, `wealth-tracker-full-backup-${WealthOS.format.today()}.xlsx`);
  }

  async function exportPdf() {
    if (!window.jspdf) throw new Error("jsPDF is required for PDF export.");
    const snap = await WealthOS.portfolio.snapshot();
    const doc = new jspdf.jsPDF();
    doc.setFontSize(18);
    doc.text("Wealth Tracker Report", 14, 18);
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 26);
    const lines = [
      ["Net worth", WealthOS.format.money(snap.currentValue)],
      ["Total investment", WealthOS.format.money(snap.investment)],
      ["Profit / loss", WealthOS.format.money(snap.profitLoss)],
      ["Monthly income", WealthOS.format.money(snap.monthlyIncome)],
      ["Monthly expense", WealthOS.format.money(snap.monthlyExpense)]
    ];
    let y = 42;
    lines.forEach(([label, value]) => {
      doc.text(label, 14, y);
      doc.text(value, 80, y);
      y += 8;
    });
    y += 8;
    doc.setFontSize(13);
    doc.text("Asset Allocation", 14, y);
    y += 8;
    doc.setFontSize(10);
    snap.allocation.forEach(item => {
      doc.text(item.label, 14, y);
      doc.text(WealthOS.format.money(item.value), 80, y);
      y += 7;
    });
    doc.save(`wealth-tracker-report-${WealthOS.format.today()}.pdf`);
  }

  function importJsonFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          await WealthOS.db.importAll(JSON.parse(reader.result));
          resolve();
        } catch (error) {
          reject(error);
        }
      };
      reader.onerror = reject;
      reader.readAsText(file);
    });
  }

  function sortRows(table, rows) {
    if (table === "transactions" || table === "expenses" || table === "dividends" || table === "interests") {
      return rows.slice().sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")) || Number(a.id || 0) - Number(b.id || 0));
    }
    return rows.slice().sort((a, b) => Number(a.id || 0) - Number(b.id || 0));
  }

  window.WealthOS = window.WealthOS || {};
  window.WealthOS.exports = { exportJson, exportCsv, exportTransactionLedgerCsv, exportExcel, exportPdf, importJsonFile };
})();
