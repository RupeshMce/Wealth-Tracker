(function () {
  const navItems = [
    ["dashboard", "Dashboard", "DB"],
    ["transactions", "Transactions", "TX"],
    ["stocks", "Stocks", "ST"],
    ["mutualFunds", "Mutual Funds", "MF"],
    ["bonds", "Bonds", "BD"],
    ["accounts", "Accounts & Brokers", "AB"],
    ["properties", "Real Estate", "RE"],
    ["insurance", "Insurance", "IN"],
    ["vehicles", "Vehicles", "VH"],
    ["gold", "Gold", "GD"],
    ["loans", "Loans", "LN"],
    ["goals", "Goals", "GL"],
    ["testimonials", "Testimonials", "TM"],
    ["reports", "Reports", "RP"],
    ["settings", "Settings", "SE"]
  ];

  function current() {
    return location.hash.replace("#/", "") || "dashboard";
  }

  window.WealthOS = window.WealthOS || {};
  window.WealthOS.routes = { navItems, current };
})();
