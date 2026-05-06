(function () {
  const charts = {};
  const palette = ["#10b981", "#0ea5e9", "#f59e0b", "#ef4444", "#8b5cf6", "#14b8a6", "#64748b"];

  function destroy(id) {
    if (charts[id]) {
      charts[id].destroy();
      delete charts[id];
    }
  }

  function renderPie(id, labels, data) {
    if (!window.Chart) return;
    destroy(id);
    charts[id] = new Chart(document.getElementById(id), {
      type: "doughnut",
      data: { labels, datasets: [{ data, backgroundColor: palette, borderWidth: 0 }] },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "bottom" } }, cutout: "64%" }
    });
  }

  function renderBar(id, labels, data, label) {
    if (!window.Chart) return;
    destroy(id);
    charts[id] = new Chart(document.getElementById(id), {
      type: "bar",
      data: { labels, datasets: [{ label, data, backgroundColor: "#0ea5e9", borderRadius: 6 }] },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }
    });
  }

  function renderLine(id, rows) {
    if (!window.Chart) return;
    destroy(id);
    charts[id] = new Chart(document.getElementById(id), {
      type: "line",
      data: {
        labels: rows.map(r => r.month),
        datasets: [
          { label: "Income", data: rows.map(r => r.income), borderColor: "#10b981", backgroundColor: "rgba(16,185,129,.12)", tension: .35, fill: true },
          { label: "Expense", data: rows.map(r => r.expense), borderColor: "#ef4444", backgroundColor: "rgba(239,68,68,.08)", tension: .35, fill: true }
        ]
      },
      options: { responsive: true, maintainAspectRatio: false, interaction: { mode: "index", intersect: false } }
    });
  }

  window.WealthOS = window.WealthOS || {};
  window.WealthOS.charts = { renderPie, renderBar, renderLine, destroy };
})();
