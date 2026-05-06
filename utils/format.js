(function () {
  const defaultSettings = { currency: "INR", locale: "en-IN", theme: "system", accent: "#10b981", autoBackup: false, priceSource: "manual", marketApiUrl: "https://nse-api-ruby.vercel.app" };

  function getSettings() {
    try {
      return Object.assign({}, defaultSettings, JSON.parse(localStorage.getItem("wealthos.settings") || "{}"));
    } catch (error) {
      return defaultSettings;
    }
  }

  function saveSettings(settings) {
    localStorage.setItem("wealthos.settings", JSON.stringify(Object.assign({}, getSettings(), settings)));
  }

  function money(value, compact) {
    const settings = getSettings();
    const amount = Number(value || 0);
    return new Intl.NumberFormat(settings.locale, {
      style: "currency",
      currency: settings.currency,
      notation: compact ? "compact" : "standard",
      maximumFractionDigits: compact ? 1 : 2
    }).format(amount);
  }

  function number(value, digits) {
    return new Intl.NumberFormat("en-IN", { maximumFractionDigits: digits == null ? 2 : digits }).format(Number(value || 0));
  }

  function pct(value) {
    return `${Number(value || 0).toFixed(2)}%`;
  }

  function today() {
    return new Date().toISOString().slice(0, 10);
  }

  function monthKey(date) {
    return String(date || today()).slice(0, 7);
  }

  function uid(prefix) {
    return `${prefix || "id"}_${Date.now()}_${Math.random().toString(16).slice(2)}`;
  }

  window.WealthOS = window.WealthOS || {};
  window.WealthOS.format = { defaultSettings, getSettings, saveSettings, money, number, pct, today, monthKey, uid };
})();
