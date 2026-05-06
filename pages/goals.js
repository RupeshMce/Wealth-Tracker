(function () {
  const fields = [
    { name: "type", label: "Goal Type", type: "select", options: ["Retirement", "House", "Marriage", "Emergency fund", "Vacation", "Education", "Other"].map(v => ({ label: v, value: v })) },
    { name: "name", label: "Goal Name", required: true },
    { name: "targetAmount", label: "Target Amount", type: "number", step: "0.01", required: true },
    { name: "currentAmount", label: "Current Amount", type: "number", step: "0.01" },
    { name: "targetDate", label: "Target Date", type: "date" },
    { type: "section", label: "Planner" },
    { name: "monthlySip", label: "Monthly SIP", type: "number", step: "0.01" },
    { name: "expectedReturn", label: "Expected Return %", type: "number", step: "0.01" },
    { name: "inflation", label: "Inflation %", type: "number", step: "0.01" },
    { name: "stepUp", label: "Step-up SIP %", type: "number", step: "0.01" }
  ];

  async function render() {
    const goals = await WealthOS.db.all("goals");
    return `<div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h3 class="text-lg font-bold">Goal & SIP Planner</h3>
        <p class="text-sm text-slate-500 dark:text-slate-400">Plan future value, inflation-adjusted targets, step-up SIPs and progress.</p>
      </div>
      <button class="primary-btn" data-add-goal>Add Goal</button>
    </div>
    <div class="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">${goals.length ? goals.map(goalCard).join("") : `<div class="lg:col-span-2 xl:col-span-3">${WealthOS.ui.emptyState("No goals yet. Add retirement, house, emergency fund, vacation or custom goals.")}</div>`}</div>`;
  }

  function goalCard(goal) {
    const pct = Math.min(100, Number(goal.currentAmount || 0) / Math.max(1, Number(goal.targetAmount || 0)) * 100);
    const years = Math.max(1, (new Date(goal.targetDate || WealthOS.format.today()) - new Date()) / 31557600000);
    const projected = WealthOS.math.futureValue(goal.monthlySip, goal.expectedReturn, years, goal.stepUp);
    const inflationTarget = Number(goal.targetAmount || 0) * Math.pow(1 + Number(goal.inflation || 0) / 100, years);
    const remaining = Math.max(0, inflationTarget - Number(goal.currentAmount || 0) - projected);
    return `<article class="panel">
      <div class="flex items-start justify-between gap-3">
        <div><h4 class="font-bold">${goal.name}</h4><p class="text-xs text-slate-500">${goal.type || "Goal"} - ${goal.targetDate || "No date"}</p></div>
        <div class="flex gap-1"><button class="secondary-btn" data-edit-goal="${goal.id}">Edit</button><button class="danger-btn" data-delete-goal="${goal.id}">Delete</button></div>
      </div>
      <div class="mt-4">
        <div class="mb-1 flex justify-between text-sm"><span>${WealthOS.format.money(goal.currentAmount)}</span><span>${WealthOS.format.pct(pct)}</span></div>
        <div class="progress-track"><div class="progress-bar" style="width:${pct}%"></div></div>
      </div>
      <dl class="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div><dt class="text-slate-500">Target</dt><dd class="font-bold">${WealthOS.format.money(goal.targetAmount)}</dd></div>
        <div><dt class="text-slate-500">Inflation target</dt><dd class="font-bold">${WealthOS.format.money(inflationTarget)}</dd></div>
        <div><dt class="text-slate-500">SIP</dt><dd class="font-bold">${WealthOS.format.money(goal.monthlySip)}</dd></div>
        <div><dt class="text-slate-500">Projected</dt><dd class="font-bold">${WealthOS.format.money(projected)}</dd></div>
        <div class="col-span-2"><dt class="text-slate-500">Remaining after projection</dt><dd class="font-bold">${WealthOS.format.money(remaining)}</dd></div>
      </dl>
    </article>`;
  }

  async function afterRender() {
    document.querySelector("[data-add-goal]").addEventListener("click", () => WealthOS.ui.openModal("Add Goal", fields, data => WealthOS.db.add("goals", data)));
    document.querySelectorAll("[data-edit-goal]").forEach(btn => btn.addEventListener("click", async () => {
      const goal = await WealthOS.db.get("goals", btn.dataset.editGoal);
      WealthOS.ui.openModal("Edit Goal", fields, data => WealthOS.db.update("goals", goal.id, data), goal);
    }));
    document.querySelectorAll("[data-delete-goal]").forEach(btn => btn.addEventListener("click", async () => {
      if (await WealthOS.ui.confirmDanger("Delete this goal?")) {
        await WealthOS.db.remove("goals", btn.dataset.deleteGoal);
        WealthOS.ui.toast("Goal deleted", "success");
        WealthOS.app.refresh();
      }
    }));
  }

  window.WealthOS.pages = window.WealthOS.pages || {};
  window.WealthOS.pages.goals = { title: "Goals", subtitle: "SIP planning, future value and target tracking.", render, afterRender };
})();
