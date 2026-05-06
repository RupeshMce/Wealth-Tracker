(function () {
  const fields = [
    { name: "direction", label: "Loan Type", type: "select", required: true, options: ["Taken", "Given"].map(v => ({ label: v === "Taken" ? "Loan I Took" : "Loan I Gave", value: v })) },
    { name: "personName", label: "Person / Lender / Borrower", required: true },
    { name: "relation", label: "Relation / Institution" },
    { name: "principal", label: "Original Amount", type: "number", step: "0.01", required: true },
    { name: "outstanding", label: "Outstanding Amount", type: "number", step: "0.01", required: true },
    { name: "interestRate", label: "Interest Rate %", type: "number", step: "0.01" },
    { name: "startDate", label: "Start Date", type: "date" },
    { name: "dueDate", label: "Due / Expected Return Date", type: "date" },
    { name: "status", label: "Status", type: "select", options: ["Active", "Closed", "Overdue"].map(v => ({ label: v, value: v })) },
    { name: "notes", label: "Notes", type: "textarea" }
  ];

  async function render() {
    const loans = await WealthOS.db.all("loans");
    const given = WealthOS.math.sum(loans.filter(l => l.direction === "Given"), "outstanding");
    const taken = WealthOS.math.sum(loans.filter(l => l.direction === "Taken"), "outstanding");
    return `<div class="grid gap-4 sm:grid-cols-3">
      ${WealthOS.ui.metric("Loans Given", WealthOS.format.money(given), "Money others owe you")}
      ${WealthOS.ui.metric("Loans Taken", WealthOS.format.money(taken), "Money you owe")}
      ${WealthOS.ui.metric("Net Loan Position", WealthOS.format.money(given - taken), "Given minus taken")}
    </div>
    <div class="mt-5 mb-4 flex flex-wrap items-center justify-between gap-3">
      <input id="loanSearch" class="field w-80" placeholder="Search loans">
      <button class="primary-btn" data-add-loan>Add Loan</button>
    </div>
    <div id="loanTable">${loanTable(loans)}</div>`;
  }

  function loanTable(rows) {
    return WealthOS.ui.table({
      rows: rows.slice().sort((a, b) => String(a.dueDate || "").localeCompare(String(b.dueDate || ""))),
      empty: "No loans yet. Add money you borrowed or money you gave to someone.",
      columns: [
        { label: "Type", render: r => `<b>${r.direction === "Given" ? "Given" : "Taken"}</b><br><small class="text-slate-500">${r.status || "Active"}</small>` },
        { label: "Person", render: r => `<b>${r.personName}</b><br><small class="text-slate-500">${r.relation || ""}</small>` },
        { label: "Principal", render: r => WealthOS.format.money(r.principal) },
        { label: "Outstanding", render: r => `<b>${WealthOS.format.money(r.outstanding)}</b>` },
        { label: "Rate", render: r => WealthOS.format.pct(r.interestRate) },
        { label: "Due", key: "dueDate" }
      ],
      actions: r => `<button class="secondary-btn" data-edit-loan="${r.id}">Edit</button> <button class="danger-btn" data-delete-loan="${r.id}">Delete</button>`
    });
  }

  async function afterRender() {
    document.querySelector("[data-add-loan]").addEventListener("click", () => WealthOS.ui.openModal("Add Loan", fields, data => WealthOS.db.add("loans", data)));
    wire();
    document.getElementById("loanSearch").addEventListener("input", async event => {
      const q = event.target.value.toLowerCase();
      const rows = (await WealthOS.db.all("loans")).filter(row => JSON.stringify(row).toLowerCase().includes(q));
      document.getElementById("loanTable").innerHTML = loanTable(rows);
      wire();
    });
  }

  function wire() {
    document.querySelectorAll("[data-edit-loan]").forEach(btn => btn.addEventListener("click", async () => {
      const loan = await WealthOS.db.get("loans", btn.dataset.editLoan);
      WealthOS.ui.openModal("Edit Loan", fields, data => WealthOS.db.update("loans", loan.id, data), loan);
    }));
    document.querySelectorAll("[data-delete-loan]").forEach(btn => btn.addEventListener("click", async () => {
      if (await WealthOS.ui.confirmDanger("Delete this loan record?")) {
        await WealthOS.db.remove("loans", btn.dataset.deleteLoan);
        WealthOS.ui.toast("Loan deleted", "success");
        WealthOS.app.refresh();
      }
    }));
  }

  window.WealthOS.pages = window.WealthOS.pages || {};
  window.WealthOS.pages.loans = { title: "Loans", subtitle: "Track loans you took and money you gave to others.", render, afterRender };
})();
