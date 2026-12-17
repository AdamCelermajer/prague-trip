/*
  lists.js: the checklist (#checklist) and tips (#tips) views. Owner: A4 (panels).
*/
(function () {
  "use strict";
  const Trip = window.Trip;
  const h = Trip.h;

  const domId = (id) => "list-ck-" + String(id).replace(/[^\w-]/g, "_");

  function glyph(name, fallback) {
    const svg = Trip.icon(name);
    return svg ? h("span", { class: "list-glyph", html: svg }) : (fallback ? h("span", { class: "list-glyph" }, fallback) : null);
  }

  /* ═══════════════════════════ Checklist ═══════════════════════════ */

  let ckRoot = null, ckProgress = null, ckList = null;

  function allItems() {
    const base = (Trip.data.checklist || []).map((it) => ({ id: it.id, text: it.text, custom: false }));
    const custom = (Trip.store.customItems() || [])
      .filter((it) => it && it.id && it.text)
      .map((it) => ({ id: String(it.id), text: String(it.text), custom: true }));
    return base.concat(custom);
  }

  function removeCustom(item) {
    const items = Trip.store.customItems() || [];
    const at = items.findIndex((it) => it.id === item.id);
    if (at < 0) return;
    const wasChecked = Trip.store.isChecked(item.id);
    const removed = items[at];
    Trip.store.setCustomItems(items.filter((_, i) => i !== at));
    if (wasChecked) Trip.store.setChecked(item.id, false);
    Trip.toast(`Removed “${item.text}”`, {
      action: "Undo",
      onAction: () => {
        const now = Trip.store.customItems() || [];
        now.splice(Math.min(at, now.length), 0, removed);
        Trip.store.setCustomItems(now);
        if (wasChecked) Trip.store.setChecked(item.id, true);
      },
    });
    // keep keyboard focus in the list
    const next = ckRoot.querySelector(".list-add-input");
    if (next) next.focus({ preventScroll: true });
  }

  function checkRow(item) {
    const id = domId(item.id);
    const checked = Trip.store.isChecked(item.id);
    return h("li", { class: "list-check" + (checked ? " is-checked" : "") },
      h("input", {
        class: "list-check-input", type: "checkbox", id, "data-id": item.id, checked,
        onchange: (e) => Trip.store.setChecked(item.id, e.target.checked),
      }),
      h("label", { class: "list-check-label", for: id },
        h("span", { class: "list-box", "aria-hidden": "true" }),
        h("span", { class: "list-check-text" }, item.text)),
      item.custom && h("button", {
        class: "list-del", type: "button", "data-id": item.id, "aria-label": `Delete “${item.text}”`,
        onclick: () => removeCustom(item),
      }, glyph("trash", "\u00d7"))
    );
  }

  function renderChecklist() {
    if (!ckList) return;
    const active = document.activeElement;
    const refocus = active && ckList.contains(active) && active.dataset.id ? active.dataset.id : null;

    const items = allItems();
    const done = items.filter((it) => Trip.store.isChecked(it.id)).length;
    ckProgress.textContent = items.length && done === items.length ? `All ${items.length} done` : `${done} of ${items.length} done`;
    ckList.replaceChildren(...items.map(checkRow));

    if (refocus) {
      const el = ckList.querySelector(`.list-check-input[data-id="${CSS.escape(refocus)}"]`);
      if (el) el.focus({ preventScroll: true });
    }
  }

  function buildChecklist(root) {
    ckRoot = root;
    ckProgress = h("p", { class: "list-progress", "aria-live": "polite" });
    ckList = h("ul", { class: "list-checks", "aria-labelledby": "list-check-title" });

    const input = h("input", {
      class: "list-add-input", id: "list-add-input", type: "text", autocomplete: "off",
      maxlength: "140", enterkeyhint: "done", placeholder: "e.g. Charge the power bank",
    });
    const form = h("form", {
      class: "list-add",
      onsubmit: (e) => {
        e.preventDefault();
        const text = input.value.replace(/\s+/g, " ").trim();
        if (!text) {
          input.focus();
          return;
        }
        const items = Trip.store.customItems() || [];
        items.push({ id: "custom-" + Date.now(), text });
        Trip.store.setCustomItems(items);
        input.value = "";
        input.focus();
      },
    },
      h("label", { class: "list-add-label", for: "list-add-input" }, "Add your own"),
      h("div", { class: "list-add-row" },
        input,
        h("button", { class: "btn btn--primary list-add-btn", type: "submit" }, glyph("plus"), h("span", null, "Add")))
    );

    root.replaceChildren(h("div", { class: "list-wrap" },
      h("div", { class: "list-headrow" },
        h("h2", { class: "list-title", id: "list-check-title" }, "Checklist"),
        ckProgress),
      ckList,
      form));
    renderChecklist();
  }

  /* ═══════════════════════════ Tips ═══════════════════════════ */

  function phrase(p) {
    return h("div", { class: "list-phrase" },
      h("p", { class: "list-phrase-cz", lang: "cs" }, p.cz),
      p.en && h("p", { class: "list-phrase-en" }, p.en),
      p.say && h("p", { class: "list-phrase-say" }, `Say it: ${p.say}`));
  }

  function places(list) {
    return h("ul", { class: "list-places" }, list.map((pl) =>
      h("li", { class: "list-place" },
        h("div", { class: "list-place-text" },
          h("span", { class: "list-place-name" }, pl.name),
          pl.where && h("span", { class: "list-place-where" }, pl.where),
          pl.note && h("span", { class: "list-place-note" }, pl.note)),
        h("a", {
          class: "btn btn--secondary list-place-map", href: Trip.links.mapsQuery(pl.maps || `${pl.name}, Prague`),
          target: "_blank", rel: "noopener", "aria-label": `Map: ${pl.name}`,
        }, glyph("map"), h("span", null, "Map")))));
  }

  function buildTips(root) {
    const sections = (Trip.data.tips || []).map((sec, i) => {
      const titleId = "list-tip-" + i;
      const items = Array.isArray(sec.items) ? sec.items.filter(Boolean) : [];
      return h("section", { class: "list-tip", "aria-labelledby": titleId },
        h("h3", { class: "list-tip-title", id: titleId }, sec.title),
        items.length ? h("ul", { class: "list-bullets" }, items.map((t) => h("li", null, t))) : null,
        sec.phrase && sec.phrase.cz ? phrase(sec.phrase) : null,
        Array.isArray(sec.places) && sec.places.length ? places(sec.places) : null);
    });
    root.replaceChildren(h("div", { class: "list-wrap" },
      h("h2", { class: "list-title" }, "Tips"),
      sections));
  }

  Trip.Lists = {
    init() {
      const ck = document.getElementById("checklist");
      if (ck) {
        buildChecklist(ck);
        Trip.on("checklist:change", renderChecklist);
      }
      const tips = document.getElementById("tips");
      if (tips) buildTips(tips);
    },
  };
})();
