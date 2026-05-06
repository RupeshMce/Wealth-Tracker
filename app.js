(function () {
  async function init() {
    try {
      applyTheme();
      renderNav();
      bindChrome();
      await WealthOS.db.seedIfEmpty();
      await navigate(WealthOS.routes.current(), true);
      window.addEventListener("hashchange", () => navigate(WealthOS.routes.current(), true));
      document.getElementById("boot").style.display = "none";
      showInsuranceRenewalAlerts();
    } catch (error) {
      console.error(error);
      const boot = document.getElementById("boot");
      boot.innerHTML = `<div class="max-w-lg p-6 text-center">
        <div class="mx-auto mb-5 h-12 w-12 rounded-xl bg-red-500"></div>
        <h1 class="text-2xl font-semibold">Wealth Tracker could not start</h1>
        <p class="mt-3 text-sm text-slate-300">${WealthOS.ui?.escapeHtml(error.message || "Startup failed")}</p>
        <p class="mt-4 text-xs text-slate-400">Refresh the page. If this happened offline, the app will now use native IndexedDB when Dexie is unavailable.</p>
      </div>`;
    }
  }

  function renderNav() {
    const nav = document.getElementById("nav");
    nav.innerHTML = WealthOS.routes.navItems.map(([key, label, icon]) => `<a class="nav-link" href="#/${key}" data-route="${key}"><span class="w-5 text-center">${icon}</span><span>${label}</span></a>`).join("");
  }

  function bindChrome() {
    document.getElementById("menuBtn").addEventListener("click", () => document.getElementById("sidebar").classList.toggle("-translate-x-full"));
    document.getElementById("themeBtn").addEventListener("click", () => {
      const activeDark = document.documentElement.classList.contains("dark");
      WealthOS.format.saveSettings({ theme: activeDark ? "light" : "dark" });
      applyTheme();
    });
    document.getElementById("quickAddBtn").addEventListener("click", () => WealthOS.app.navigate("transactions").then(() => document.querySelector("[data-action='add-transaction']")?.click()));
    document.getElementById("globalSearch").addEventListener("keydown", event => {
      if (event.key === "Enter") {
        const q = event.target.value.trim();
        if (q) location.hash = `#/transactions`;
      }
    });
    document.addEventListener("click", event => {
      if (event.target.closest(".nav-link") && innerWidth < 1024) document.getElementById("sidebar").classList.add("-translate-x-full");
    });
  }

  async function navigate(key, fromHash) {
    const route = key || "dashboard";
    if (!fromHash && location.hash !== `#/${route}`) location.hash = `#/${route}`;
    const page = WealthOS.pages[route] || WealthOS.pages.dashboard;
    document.getElementById("pageTitle").textContent = page.title;
    document.getElementById("pageSubtitle").textContent = page.subtitle || "";
    document.querySelectorAll(".nav-link").forEach(a => a.classList.toggle("active", a.dataset.route === route));
    const snap = await WealthOS.portfolio.snapshot();
    document.getElementById("page").innerHTML = await page.render(snap);
    if (page.afterRender) await page.afterRender(snap);
  }

  function refresh() {
    return navigate(WealthOS.routes.current(), true);
  }

  function applyTheme() {
    const settings = WealthOS.format.getSettings();
    const dark = settings.theme === "dark" || (settings.theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.style.setProperty("--accent", settings.accent || "#10b981");
  }

  async function showInsuranceRenewalAlerts() {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const policies = await WealthOS.db.all("insurance");
      const dueSoon = policies
        .map(policy => {
          const dueDate = policy.dueDate ? new Date(policy.dueDate) : null;
          if (!dueDate || isNaN(dueDate)) return null;
          dueDate.setHours(0, 0, 0, 0);
          const daysLeft = Math.ceil((dueDate - today) / 86400000);
          return Object.assign({}, policy, { daysLeft });
        })
        .filter(policy => policy && policy.daysLeft <= 30)
        .sort((a, b) => a.daysLeft - b.daysLeft);
      if (!dueSoon.length) return;
      const root = document.getElementById("modalRoot");
      root.innerHTML = `<div class="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/55 p-0 sm:items-center sm:p-4">
        <div class="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-t-xl bg-white p-5 shadow-2xl dark:bg-slate-950 sm:rounded-xl">
          <div class="mb-4 flex items-center justify-between gap-3">
            <div>
              <h3 class="text-lg font-bold">Insurance Renewal Alerts</h3>
              <p class="text-sm text-slate-500 dark:text-slate-400">Policies due or overdue within 30 days.</p>
            </div>
            <button type="button" class="icon-btn" data-close-renewal-alert aria-label="Close">X</button>
          </div>
          <div class="space-y-3">
            ${dueSoon.map(policy => `<div class="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm dark:border-amber-900 dark:bg-amber-950/50">
              <div class="flex justify-between gap-3">
                <div>
                  <b>${WealthOS.ui.escapeHtml(policy.insuredName || policy.policyNumber || "Policy")}</b>
                  <p class="text-slate-600 dark:text-slate-300">${WealthOS.ui.escapeHtml(policy.type || "")} - ${WealthOS.ui.escapeHtml(policy.provider || "")}</p>
                  <p class="text-xs text-slate-500">Policy: ${WealthOS.ui.escapeHtml(policy.policyNumber || "-")} | Relation: ${WealthOS.ui.escapeHtml(policy.relation || "-")}</p>
                </div>
                <div class="text-right">
                  <b>${policy.dueDate}</b>
                  <p class="${policy.daysLeft < 0 ? "text-red-600" : "text-amber-700 dark:text-amber-300"}">${policy.daysLeft < 0 ? `${Math.abs(policy.daysLeft)} days overdue` : `${policy.daysLeft} days left`}</p>
                  <p class="text-xs">${WealthOS.format.money(policy.premium)}</p>
                </div>
              </div>
            </div>`).join("")}
          </div>
          <div class="mt-5 flex justify-end gap-2">
            <button class="secondary-btn" data-go-insurance>Open Insurance</button>
            <button class="primary-btn" data-close-renewal-alert>Done</button>
          </div>
        </div>
      </div>`;
      root.querySelectorAll("[data-close-renewal-alert]").forEach(btn => btn.addEventListener("click", () => { root.innerHTML = ""; }));
      root.querySelector("[data-go-insurance]")?.addEventListener("click", () => {
        root.innerHTML = "";
        navigate("insurance");
      });
    } catch (error) {
      console.error(error);
    }
  }

  window.WealthOS = window.WealthOS || {};
  window.WealthOS.app = { init, navigate, refresh, applyTheme };
  window.addEventListener("DOMContentLoaded", init);
})();
