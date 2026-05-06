(function () {
  async function render() {
    const settings = WealthOS.format.getSettings();
    const backups = (await WealthOS.db.all("backups")).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    return `<div class="grid gap-5 xl:grid-cols-[.9fr_1.1fr]">
      ${WealthOS.ui.panel("Preferences", `
        <form id="settingsForm" class="grid gap-4 sm:grid-cols-2">
          <label><span class="label">Theme</span><select name="theme" class="field"><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select></label>
          <label><span class="label">Currency</span><select name="currency" class="field">${["INR", "USD", "EUR", "GBP", "SGD", "AED"].map(c => `<option value="${c}">${c}</option>`).join("")}</select></label>
          <label><span class="label">Locale</span><input name="locale" class="field" value="${settings.locale}"></label>
          <label><span class="label">Accent</span><input name="accent" class="field h-11" type="color" value="${settings.accent}"></label>
          <label><span class="label">Stock Price Source</span><select name="priceSource" class="field"><option value="manual">Manual only</option><option value="indian-open-api">Indian open API</option></select></label>
          <label><span class="label">Market API URL</span><input name="marketApiUrl" class="field" value="${settings.marketApiUrl}"></label>
          <label class="flex items-center gap-3 sm:col-span-2"><input name="autoBackup" type="checkbox" class="h-5 w-5 rounded"> <span class="text-sm font-semibold">Auto backup reminder</span></label>
          <div class="sm:col-span-2 flex gap-2"><button class="primary-btn">Save Settings</button><button type="button" class="danger-btn" data-reset>Reset App Data</button></div>
        </form>
      `)}
      ${WealthOS.ui.panel("Backup History", backups.length ? WealthOS.ui.table({
        rows: backups,
        columns: [{ label: "Name", key: "name" }, { label: "Created", key: "createdAt" }, { label: "Size", render: r => `${Math.round(Number(r.size || 0) / 1024)} KB` }],
        actions: () => ""
      }) : WealthOS.ui.emptyState("No backups exported from this browser yet."))}
    </div>
    <div class="mt-5">${WealthOS.ui.panel("Local Data Warning", `<p class="text-sm text-slate-600 dark:text-slate-300">Wealth Tracker stores everything in IndexedDB inside Chrome or Edge. Clearing browser data, site data, or using aggressive cleanup tools may delete local finance records. JSON backups are the portable source of truth.</p>`)}</div>`;
  }

  async function afterRender() {
    const form = document.getElementById("settingsForm");
    const settings = WealthOS.format.getSettings();
    form.elements.theme.value = settings.theme;
    form.elements.currency.value = settings.currency;
    form.elements.locale.value = settings.locale;
    form.elements.accent.value = settings.accent;
    form.elements.priceSource.value = settings.priceSource;
    form.elements.marketApiUrl.value = settings.marketApiUrl;
    form.elements.autoBackup.checked = Boolean(settings.autoBackup);
    form.addEventListener("submit", event => {
      event.preventDefault();
      WealthOS.format.saveSettings({
        theme: form.elements.theme.value,
        currency: form.elements.currency.value,
        locale: form.elements.locale.value,
        accent: form.elements.accent.value,
        priceSource: form.elements.priceSource.value,
        marketApiUrl: form.elements.marketApiUrl.value,
        autoBackup: form.elements.autoBackup.checked
      });
      WealthOS.app.applyTheme();
      WealthOS.ui.toast("Settings saved", "success");
      WealthOS.app.refresh();
    });
    document.querySelector("[data-reset]").addEventListener("click", async () => {
      if (await WealthOS.ui.confirmDanger("Reset all local Wealth Tracker data? Export a backup first. This cannot be undone.")) {
        await WealthOS.db.reset();
        WealthOS.ui.toast("App data reset", "success");
        WealthOS.app.navigate("dashboard");
      }
    });
  }

  window.WealthOS.pages = window.WealthOS.pages || {};
  window.WealthOS.pages.settings = { title: "Settings", subtitle: "Theme, currency, backups and data controls.", render, afterRender };
})();
