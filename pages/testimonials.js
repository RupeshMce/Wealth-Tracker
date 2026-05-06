(function () {
  const fields = [
    { name: "year", label: "Year", type: "number", required: true },
    { name: "title", label: "Title", required: true },
    { name: "mood", label: "Tone", type: "select", options: ["Proud", "Grateful", "Focused", "Learning", "Reset"].map(v => ({ label: v, value: v })) },
    { name: "achievement", label: "Yearly Achievement", type: "textarea" },
    { name: "remarks", label: "Remarks / Appreciation", type: "textarea" },
    { name: "goalsPlan", label: "Goals And Plan Ahead", type: "textarea" }
  ];

  async function render() {
    const rows = (await WealthOS.db.all("testimonials")).sort((a, b) => Number(b.year || 0) - Number(a.year || 0));
    return `<div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h3 class="text-lg font-bold">Testimonials</h3>
        <p class="text-sm text-slate-500 dark:text-slate-400">Write yearly achievements, appreciation notes, remarks and plans.</p>
      </div>
      <button class="primary-btn" data-add-testimonial>Add Year Note</button>
    </div>
    <div class="grid gap-4 lg:grid-cols-2">${rows.length ? rows.map(card).join("") : `<div class="lg:col-span-2">${WealthOS.ui.emptyState("No yearly notes yet. Add your achievements, lessons, appreciation and plans.")}</div>`}</div>`;
  }

  function card(row) {
    return `<article class="panel">
      <div class="flex items-start justify-between gap-3">
        <div><p class="text-xs font-bold uppercase text-slate-500">${row.year || ""} - ${row.mood || "Note"}</p><h4 class="mt-1 text-lg font-bold">${row.title}</h4></div>
        <div class="flex gap-1"><button class="secondary-btn" data-edit-testimonial="${row.id}">Edit</button><button class="danger-btn" data-delete-testimonial="${row.id}">Delete</button></div>
      </div>
      ${block("Achievement", row.achievement)}
      ${block("Remarks", row.remarks)}
      ${block("Goals And Plan", row.goalsPlan)}
    </article>`;
  }

  function block(label, text) {
    return text ? `<div class="mt-4"><p class="text-xs font-bold uppercase text-slate-500">${label}</p><p class="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700 dark:text-slate-200">${WealthOS.ui.escapeHtml(text)}</p></div>` : "";
  }

  async function afterRender() {
    document.querySelector("[data-add-testimonial]").addEventListener("click", () => {
      WealthOS.ui.openModal("Add Year Note", fields, data => WealthOS.db.add("testimonials", data), { year: new Date().getFullYear() });
    });
    wire();
  }

  function wire() {
    document.querySelectorAll("[data-edit-testimonial]").forEach(btn => btn.addEventListener("click", async () => {
      const row = await WealthOS.db.get("testimonials", btn.dataset.editTestimonial);
      WealthOS.ui.openModal("Edit Year Note", fields, data => WealthOS.db.update("testimonials", row.id, data), row);
    }));
    document.querySelectorAll("[data-delete-testimonial]").forEach(btn => btn.addEventListener("click", async () => {
      if (await WealthOS.ui.confirmDanger("Delete this yearly note?")) {
        await WealthOS.db.remove("testimonials", btn.dataset.deleteTestimonial);
        WealthOS.ui.toast("Year note deleted", "success");
        WealthOS.app.refresh();
      }
    }));
  }

  window.WealthOS.pages = window.WealthOS.pages || {};
  window.WealthOS.pages.testimonials = { title: "Testimonials", subtitle: "Yearly achievements, appreciation, remarks and future planning.", render, afterRender };
})();
