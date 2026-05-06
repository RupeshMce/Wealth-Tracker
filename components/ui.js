(function () {
  function toast(message, type) {
    const root = document.getElementById("toastRoot");
    const el = document.createElement("div");
    const colors = { success: "#059669", error: "#dc2626", warn: "#d97706", info: "#2563eb" };
    el.className = "toast";
    el.style.background = colors[type || "info"];
    el.textContent = message;
    root.appendChild(el);
    setTimeout(() => el.remove(), 3600);
  }

  function metric(label, value, detail, tone) {
    return `<div class="metric-card">
      <p class="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">${label}</p>
      <p class="mt-2 text-2xl font-bold ${tone || ""}">${value}</p>
      ${detail ? `<p class="mt-1 text-sm text-slate-500 dark:text-slate-400">${detail}</p>` : ""}
    </div>`;
  }

  function panel(title, body, actions) {
    return `<section class="panel">
      <div class="mb-4 flex items-center justify-between gap-3">
        <h3 class="text-base font-bold">${title}</h3>
        ${actions || ""}
      </div>
      ${body}
    </section>`;
  }

  function emptyState(text) {
    return `<div class="rounded-lg border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">${text}</div>`;
  }

  function table(options) {
    const rows = options.rows || [];
    const cols = options.columns || [];
    if (!rows.length) return emptyState(options.empty || "No records yet.");
    return `<div class="table-card overflow-x-auto">
      <table class="data-table">
        <thead><tr>${cols.map(col => `<th data-sort="${col.key || ""}">${col.label}</th>`).join("")}<th>Actions</th></tr></thead>
        <tbody>${rows.map(row => `<tr>${cols.map(col => `<td>${col.render ? col.render(row) : escapeHtml(row[col.key])}</td>`).join("")}<td class="whitespace-nowrap">${options.actions ? options.actions(row) : ""}</td></tr>`).join("")}</tbody>
      </table>
    </div>`;
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  }

  function openModal(title, fields, onSubmit, initial) {
    const root = document.getElementById("modalRoot");
    const id = `form_${Date.now()}`;
    root.innerHTML = `<div class="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/55 p-0 sm:items-center sm:p-4">
      <div class="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-xl bg-white shadow-2xl dark:bg-slate-950 sm:rounded-xl">
        <form id="${id}" class="p-5">
          <div class="mb-5 flex items-center justify-between gap-3">
            <h3 class="text-lg font-bold">${title}</h3>
            <button type="button" class="icon-btn" data-close-modal aria-label="Close">X</button>
          </div>
          <div class="grid gap-4 sm:grid-cols-2">
            ${fields.map(fieldHtml).join("")}
          </div>
          <div class="mt-6 flex justify-end gap-2">
            <button type="button" class="secondary-btn" data-close-modal>Cancel</button>
            <button class="primary-btn">Save</button>
          </div>
        </form>
      </div>
    </div>`;
    root.querySelectorAll("[data-close-modal]").forEach(btn => btn.addEventListener("click", closeModal));
    const form = document.getElementById(id);
    (fields || []).forEach(field => {
      const input = form.elements[field.name];
      const value = initial && initial[field.name] != null ? initial[field.name] : field.value;
      if (input && value != null) input.value = value;
    });
    form.addEventListener("submit", async event => {
      event.preventDefault();
      const data = {};
      fields.forEach(field => {
        if (field.type === "section") return;
        const input = form.elements[field.name];
        data[field.name] = field.type === "number" ? Number(input.value || 0) : input.value;
        if (field.required && !String(input.value || "").trim()) input.setCustomValidity("Required");
        else if (input) input.setCustomValidity("");
      });
      if (!form.reportValidity()) return;
      try {
        await onSubmit(data);
        closeModal();
        toast("Saved successfully", "success");
        WealthOS.app.refresh();
      } catch (error) {
        console.error(error);
        toast(error.message || "Could not save record", "error");
      }
    });
  }

  function fieldHtml(field) {
    if (field.type === "section") return `<div class="sm:col-span-2 border-t border-slate-200 pt-4 text-sm font-bold dark:border-slate-800">${field.label}</div>`;
    const attrs = `${field.required ? "required" : ""} ${field.step ? `step="${field.step}"` : ""} ${field.min != null ? `min="${field.min}"` : ""}`;
    if (field.type === "select") {
      return `<label class="${field.wide ? "sm:col-span-2" : ""}"><span class="label">${field.label}</span><select class="field" name="${field.name}" ${attrs}>${(field.options || []).map(o => `<option value="${o.value}">${o.label}</option>`).join("")}</select></label>`;
    }
    if (field.type === "textarea") {
      return `<label class="sm:col-span-2"><span class="label">${field.label}</span><textarea class="field min-h-24" name="${field.name}" ${attrs}></textarea></label>`;
    }
    return `<label class="${field.wide ? "sm:col-span-2" : ""}"><span class="label">${field.label}</span><input class="field" name="${field.name}" type="${field.type || "text"}" ${attrs}></label>`;
  }

  function closeModal() {
    document.getElementById("modalRoot").innerHTML = "";
  }

  async function confirmDanger(message) {
    return window.confirm(message);
  }

  window.WealthOS = window.WealthOS || {};
  window.WealthOS.ui = { toast, metric, panel, table, emptyState, openModal, closeModal, confirmDanger, escapeHtml };
})();
