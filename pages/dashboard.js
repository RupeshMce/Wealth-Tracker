(function () {
  async function render() {
    const snap = await WealthOS.portfolio.snapshot();
    const { metric, panel } = WealthOS.ui;
    const plTone = snap.profitLoss >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400";
    return `
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        ${metric("Total Net Worth", WealthOS.format.money(snap.currentValue), "All local assets combined")}
        ${metric("Total Investment", WealthOS.format.money(snap.investment), "Cost and principal")}
        ${metric("Profit / Loss", WealthOS.format.money(snap.profitLoss), WealthOS.format.pct((snap.profitLoss / Math.max(1, snap.investment)) * 100), plTone)}
        ${metric("Cash Flow", WealthOS.format.money(snap.monthlyIncome - snap.monthlyExpense), `${WealthOS.format.money(snap.monthlyIncome)} in / ${WealthOS.format.money(snap.monthlyExpense)} out`)}
      </div>
      <div class="mt-5 grid gap-5 xl:grid-cols-[1.1fr_.9fr]">
        ${panel("Asset Allocation", `<div class="h-80"><canvas id="assetPie"></canvas></div>`)}
        ${panel("Monthly Trends", `<div class="h-80"><canvas id="trendLine"></canvas></div>`)}
      </div>
      <div class="mt-5 grid gap-5 xl:grid-cols-2">
        ${panel("Sector Allocation", `<div class="h-72"><canvas id="sectorBar"></canvas></div>`)}
        ${panel("Goal Progress", goalList(snap.goalProgress))}
      </div>
      <div class="mt-5 grid gap-5 xl:grid-cols-3">
        ${panel("SIP Progress", sipList(snap.goals))}
        ${panel("Upcoming Reminders", await reminders())}
        ${panel("Data Safety", `<p class="text-sm text-slate-600 dark:text-slate-300">All records are stored in IndexedDB on this browser. Clearing site data can erase Wealth Tracker. Export JSON backups from Reports or Settings regularly.</p><button class="primary-btn mt-4" data-action="export-json">Export Backup</button>`)}
      </div>`;
  }

  function afterRender(snap) {
    WealthOS.charts.renderPie("assetPie", snap.allocation.map(a => a.label), snap.allocation.map(a => a.value));
    WealthOS.charts.renderLine("trendLine", snap.monthlyTrend);
    WealthOS.charts.renderBar("sectorBar", snap.sectorAllocation.map(s => s.label), snap.sectorAllocation.map(s => s.value), "Value");
    document.querySelector("[data-action='export-json']")?.addEventListener("click", WealthOS.exports.exportJson);
  }

  function goalList(items) {
    if (!items.length) return WealthOS.ui.emptyState("Create goals to track SIP and target progress.");
    return `<div class="space-y-4">${items.map(({ goal, percent }) => `<div>
      <div class="mb-1 flex justify-between text-sm"><span class="font-semibold">${goal.name}</span><span>${WealthOS.format.pct(percent)}</span></div>
      <div class="progress-track"><div class="progress-bar" style="width:${Math.min(100, percent)}%"></div></div>
      <p class="mt-1 text-xs text-slate-500">${WealthOS.format.money(goal.currentAmount)} of ${WealthOS.format.money(goal.targetAmount)}</p>
    </div>`).join("")}</div>`;
  }

  function sipList(goals) {
    if (!goals.length) return WealthOS.ui.emptyState("No SIP goals configured.");
    return `<div class="space-y-3">${goals.map(goal => {
      const fv = WealthOS.math.futureValue(goal.monthlySip, goal.expectedReturn, 10, goal.stepUp);
      return `<div class="rounded-lg bg-slate-50 p-3 dark:bg-slate-900">
        <div class="flex justify-between gap-3 text-sm"><b>${goal.name}</b><span>${WealthOS.format.money(goal.monthlySip || 0)}</span></div>
        <p class="mt-1 text-xs text-slate-500">Projected 10Y value: ${WealthOS.format.money(fv)}</p>
      </div>`;
    }).join("")}</div>`;
  }

  async function reminders() {
    const [insurance, bonds] = await Promise.all([WealthOS.db.all("insurance"), WealthOS.db.all("bonds")]);
    const rows = [
      ...insurance.map(i => ({ title: `${i.type} premium`, date: i.dueDate, amount: i.premium })),
      ...bonds.map(b => ({ title: `${b.issuer} maturity`, date: b.maturityDate, amount: b.currentValue }))
    ].filter(r => r.date).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5);
    if (!rows.length) return WealthOS.ui.emptyState("No upcoming renewals or maturities.");
    return `<div class="space-y-2">${rows.map(r => `<div class="flex justify-between gap-3 rounded-lg bg-slate-50 p-3 text-sm dark:bg-slate-900"><span>${r.title}<br><small class="text-slate-500">${r.date}</small></span><b>${WealthOS.format.money(r.amount)}</b></div>`).join("")}</div>`;
  }

  window.WealthOS.pages = window.WealthOS.pages || {};
  window.WealthOS.pages.dashboard = { title: "Dashboard", subtitle: "A consolidated view of your wealth.", render, afterRender };
})();
