(function () {
  function sum(items, selector) {
    return (items || []).reduce((total, item) => {
      const value = typeof selector === "function" ? selector(item) : selector ? item[selector] : item;
      return total + Number(value || 0);
    }, 0);
  }

  function groupBy(items, keyer) {
    return (items || []).reduce((map, item) => {
      const key = typeof keyer === "function" ? keyer(item) : item[keyer];
      map[key || "Unassigned"] = map[key || "Unassigned"] || [];
      map[key || "Unassigned"].push(item);
      return map;
    }, {});
  }

  function weightedAverage(items, qtyKey, priceKey) {
    const qty = sum(items, item => item[qtyKey]);
    if (!qty) return 0;
    return sum(items, item => Number(item[qtyKey] || 0) * Number(item[priceKey] || 0)) / qty;
  }

  function futureValue(monthlySip, annualReturn, years, stepUpPct) {
    const months = years * 12;
    const monthlyRate = annualReturn / 100 / 12;
    let value = 0;
    let sip = Number(monthlySip || 0);
    for (let month = 1; month <= months; month++) {
      if (month > 1 && (month - 1) % 12 === 0) sip *= 1 + Number(stepUpPct || 0) / 100;
      value = (value + sip) * (1 + monthlyRate);
    }
    return value;
  }

  function xirr(cashflows) {
    if (!cashflows || cashflows.length < 2) return 0;
    const dated = cashflows.map(c => ({ amount: Number(c.amount), date: new Date(c.date) })).filter(c => c.amount && !isNaN(c.date));
    if (!dated.some(c => c.amount > 0) || !dated.some(c => c.amount < 0)) return 0;
    const first = dated[0].date;
    const npv = rate => dated.reduce((total, c) => total + c.amount / Math.pow(1 + rate, (c.date - first) / 31557600000), 0);
    let rate = 0.1;
    for (let i = 0; i < 60; i++) {
      const value = npv(rate);
      const derivative = (npv(rate + 0.0001) - value) / 0.0001;
      if (Math.abs(derivative) < 1e-8) break;
      const next = rate - value / derivative;
      if (!isFinite(next)) break;
      if (Math.abs(next - rate) < 1e-7) return next * 100;
      rate = Math.max(-0.9999, next);
    }
    return rate * 100;
  }

  window.WealthOS = window.WealthOS || {};
  window.WealthOS.math = { sum, groupBy, weightedAverage, futureValue, xirr };
})();
