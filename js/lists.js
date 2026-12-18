/*
  lists.js: the Book (#book), Buy (#buy), Budget (#budget) and Tips (#tips) views. Owner: panels (B4).
  Book: TRIP.bookings with a "booked" checkbox (Trip.store.isBooked). Buy: TRIP.buy by day with a
  "bought" checkbox. Budget: Trip.budget.day(date) per day, the whole-trip items and a grand total.
  Trip.Lists.reveal(view, id) switches view and scrolls to one booking / item (used by the timeline).
*/
(function () {
  "use strict";
  const Trip = window.Trip;
  const h = Trip.h;

  const domId = (prefix, id) => prefix + String(id).replace(/[^\w-]/g, "_");

  function glyph(name, fallback) {
    const svg = Trip.icon(name);
    return svg ? h("span", { class: "list-glyph", html: svg }) : (fallback ? h("span", { class: "list-glyph" }, fallback) : null);
  }

  /* ── money, dates, who ───────────────────────────────────── */

  const NBSP = "\u00a0";
  /** 1240 -> "1 240 CZK" (no-break spaces) */
  function czk(n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP) + NBSP + "CZK";
  }
  /** <span class="price">≈ 1 240 CZK</span>; "Free" for 0; null when unknown */
  function amount(n, estimate, cls) {
    if (n == null) return null;
    return h("span", { class: "price" + (cls ? " " + cls : "") },
      n > 0 && estimate && h("span", { class: "est", title: "Estimate", "aria-hidden": "true" }, "\u2248"),
      n > 0 && estimate && h("span", { class: "sr-only" }, "about "),
      n === 0 ? "Free" : czk(n));
  }
  /** "620 CZK each" / "one person" / "for both" under an item's total */
  function perText(b) {
    if (typeof b.total === "number" || typeof b.czk !== "number" || b.czk === 0) return null;
    if (b.per === "group") return "for both";
    const n = b.people == null ? 2 : b.people;
    return n === 1 ? "one person" : `${czk(b.czk)} each`;
  }

  const shortDateFmt = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
  /** "2026-12-20" -> "Sun 20 Dec" */
  function shortDate(date) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date || "");
    return m ? shortDateFmt.format(new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]))) : "";
  }

  function telHref(phone) {
    const digits = String(phone || "").replace(/[^\d+]/g, "");
    return digits.replace(/\D/g, "").length >= 6 ? "tel:" + digits : null;
  }

  function whoChip(who) {
    const key = String(who).toLowerCase().replace(/[^a-z]/g, "");
    return h("span", { class: "who-chip" + (key ? " who-chip--" + key : "") }, String(who));
  }

  const stopOf = (id) => (id ? Trip.getStop(id) : null);

  /** the days in the data plus any dates only the buy list mentions, in order */
  function buyDates() {
    const dates = Trip.days.map((d) => d.date);
    for (const b of Trip.data.buy || []) if (b && b.date && !dates.includes(b.date)) dates.push(b.date);
    return dates.sort();
  }

  /** keep keyboard focus on the same checkbox across a re-render */
  function rerender(container, fn) {
    if (!container) return;
    const a = document.activeElement;
    const key = a && container.contains(a) && a.id ? a.id : null;
    fn();
    if (key) {
      const el = document.getElementById(key);
      if (el) el.focus({ preventScroll: true });
    }
  }

  function headRow(title, id, progress) {
    return h("div", { class: "list-headrow" },
      h("h2", { class: "list-title", id }, title),
      progress);
  }

  /* ═══════════════════════════ Book ═══════════════════════════ */

  let bookRoot = null;

  function bookWhen(b) {
    const found = stopOf(b.stop);
    const time = b.time || (found ? Trip.stopTimeLabel(found.stop) : null);
    return [shortDate(b.date), time].filter(Boolean).join(", ");
  }

  function bookCard(b) {
    const id = domId("list-book-", b.id);
    const booked = Trip.store.isBooked(b.id);
    const found = stopOf(b.stop);
    const url = b.url ? Trip.safeUrl(b.url) : null;
    const tel = telHref(b.phone);
    const mail = /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(b.email || "") ? "mailto:" + b.email : null;
    const when = bookWhen(b);
    const mapsOnly = !url && !tel && found && !found.stop.flight;

    const actions = [
      url && h("a", { class: "btn btn--primary list-act", href: url, target: "_blank", rel: "noopener" },
        glyph("external"), h("span", null, "Open booking page")),
      tel && h("a", { class: "btn btn--secondary list-act", href: tel },
        glyph("phone"), h("span", null, `Call ${b.phone}`)),
      mail && h("a", { class: "btn btn--secondary list-act", href: mail }, glyph("mail"), h("span", null, "Email")),
      // nothing to book with yet: the Google Maps place card has the phone number and website
      mapsOnly && h("a", {
        class: "btn btn--secondary list-act", href: Trip.links.maps(found.stop), target: "_blank", rel: "noopener",
      }, glyph("map"), h("span", null, "Google Maps")),
      found && h("button", {
        class: "btn btn--ghost list-act list-act--stop", type: "button", onclick: () => Trip.openStop(found.stop.id),
      }, h("span", null, "See the stop"), glyph("chevron-right")),
    ].filter(Boolean);

    return h("li", { class: "list-book" + (booked ? " is-checked" : ""), "data-book": b.id },
      h("div", { class: "list-check" },
        h("input", {
          class: "list-check-input", type: "checkbox", id, "data-id": b.id, checked: booked,
          onchange: (e) => Trip.store.setBooked(b.id, e.target.checked),
        }),
        h("label", { class: "list-check-label", for: id },
          h("span", { class: "list-box", "aria-hidden": "true" }),
          h("span", { class: "list-check-body" },
            h("span", { class: "list-check-text list-book-title" }, b.title),
            when && h("span", { class: "list-book-when" }, when),
            h("span", { class: "list-book-state" }, booked ? "Booked" : "Not booked yet")))),
      b.note && h("p", { class: "list-book-note" }, b.note),
      mapsOnly && !booked && h("p", { class: "list-book-hint" }, "No booking link yet. Google Maps has their phone number and website."),
      actions.length ? h("div", { class: "list-actions" }, actions) : null);
  }

  function renderBook() {
    if (!bookRoot) return;
    rerender(bookRoot, () => {
      const items = (Trip.data.bookings || []).filter((b) => b && b.id && b.title);
      const done = items.filter((b) => Trip.store.isBooked(b.id)).length;
      const progress = h("p", { class: "list-progress", "aria-live": "polite" },
        items.length && done === items.length ? `All ${items.length} booked` : `${done} of ${items.length} booked`);
      bookRoot.replaceChildren(h("div", { class: "list-wrap" },
        headRow("Bookings", "list-book-title", progress),
        h("p", { class: "list-lead" }, "Tick each one off once it's booked."),
        items.length
          ? h("ul", { class: "list-books", "aria-labelledby": "list-book-title" }, items.map(bookCard))
          : h("p", { class: "list-empty" }, "Nothing to book.")));
    });
  }

  /* ═══════════════════════════ Buy ═══════════════════════════ */

  let buyRoot = null;

  /** a 0 CZK / free item is information, not a purchase to tick off */
  const isFree = (b) => Trip.budget.itemTotal(b) === 0;

  function buyRow(b) {
    const id = domId("list-buy-", b.id);
    const free = isFree(b);
    const bought = !free && Trip.store.isBought(b.id);
    const total = Trip.budget.itemTotal(b);
    const per = perText(b);
    const found = stopOf(b.stop);
    const who = found && found.stop.who;

    return h("li", { class: "list-buy" + (bought ? " is-bought" : "") + (free ? " is-free" : ""), "data-buy": b.id },
      free ? h("span", { class: "list-buy-box list-buy-box--free", "aria-hidden": "true" }, glyph("check"))
        : [h("input", {
          class: "list-check-input", type: "checkbox", id, "data-id": b.id, checked: bought,
          onchange: (e) => Trip.store.setBought(b.id, e.target.checked),
        }),
        h("label", { class: "list-buy-box", for: id },
          h("span", { class: "list-box", "aria-hidden": "true" }),
          h("span", { class: "sr-only" }, `Bought: ${b.title}`))],
      // the title (with its price lines) opens the stop's sheet
      h(found ? "button" : "div", {
        class: "list-buy-text", type: found ? "button" : null,
        onclick: found ? () => Trip.openStop(found.stop.id) : null,
      },
        h("span", { class: "list-buy-name" }, b.title),
        b.price && h("span", { class: "list-buy-price price" }, b.price),
        b.note && h("span", { class: "list-buy-note" }, b.note),
        who && h("span", { class: "list-buy-who" }, whoChip(who))),
      h("div", { class: "list-buy-amount" },
        total == null
          ? h("span", { class: "list-buy-unknown" }, "Not priced")
          : amount(total, b.estimate, "list-buy-total"),
        per && h("span", { class: "list-buy-per price" }, per)));
  }

  const buyOpen = new Map(); // group key -> open (the user's choice, kept across re-renders)

  /** today's group is open; past days are closed; future days closed but with a count + subtotal */
  function buyGroupOpen(key) {
    if (buyOpen.has(key)) return buyOpen.get(key);
    const today = Trip.time.now().date;
    const dates = Trip.days.map((d) => d.date);
    if (key === "any") return false;
    if (dates.includes(today)) return key === today;
    return today < dates[0] && key === dates[0]; // before the trip: the first day
  }

  function buyGroup(g) {
    const hid = "list-buy-day-" + g.key;
    const today = Trip.time.now().date;
    const past = g.key !== "any" && g.key < today;
    const items = g.items.filter((b) => !isFree(b));
    const left = items.filter((b) => !Trip.store.isBought(b.id)).length;
    let sub = 0, est = false;
    for (const b of g.items) {
      const t = Trip.budget.itemTotal(b);
      if (t != null) { sub += t; est = est || !!b.estimate; }
    }
    const count = !items.length ? (g.items.length === 1 ? "1 item" : `${g.items.length} items`)
      : left === 0 ? `All ${items.length} bought`
      : left === items.length ? (items.length === 1 ? "1 to buy" : `${items.length} to buy`)
      : `${left} of ${items.length} left`;
    const det = h("details", {
      class: "list-group list-bgroup" + (past ? " is-past" : "") + (g.key === today ? " is-today" : ""),
      "data-group": g.key, open: buyGroupOpen(g.key) || null,
    },
      h("summary", { class: "list-bgroup-sum" },
        h("span", { class: "list-bgroup-text" },
          h("span", { class: "list-group-title", id: hid },
            h("span", null, g.title, g.key === today ? h("span", { class: "list-today" }, "Today") : null),
            g.sub && h("span", { class: "list-group-sub" }, g.sub)),
          h("span", { class: "list-bgroup-count" }, count)),
        h("span", { class: "list-bgroup-total" }, sub > 0 ? amount(sub, est) : null),
        glyph("chevron-down", "\u25be")),
      h("ul", { class: "list-buys", "aria-labelledby": hid }, g.items.map(buyRow)));
    det.addEventListener("toggle", () => buyOpen.set(g.key, det.open));
    return det;
  }

  function renderBuy() {
    if (!buyRoot) return;
    rerender(buyRoot, () => {
      const all = (Trip.data.buy || []).filter((b) => b && b.id && b.title);
      const paid = all.filter((b) => !isFree(b));
      const done = paid.filter((b) => Trip.store.isBought(b.id)).length;
      const progress = h("p", { class: "list-progress", "aria-live": "polite" },
        paid.length && done === paid.length ? `All ${paid.length} bought` : `${done} of ${paid.length} bought`);

      const groups = buyDates().map((date) => {
        const day = Trip.getDay(date);
        return { key: date, title: shortDate(date), sub: day ? day.title : null, items: all.filter((b) => b.date === date) };
      });
      groups.push({ key: "any", title: "Any day", sub: "Whenever you need it", items: all.filter((b) => !b.date) });

      buyRoot.replaceChildren(h("div", { class: "list-wrap" },
        headRow("To buy", "list-buy-title", progress),
        h("p", { class: "list-lead" }, "Tickets and things to pay for, with totals for the two of you. Tick each one once it's bought."),
        h("div", { class: "list-bgroups" }, groups.filter((g) => g.items.length).map(buyGroup)),
        all.length ? null : h("p", { class: "list-empty" }, "Nothing to buy.")));
    });
  }

  /* ═══════════════════════════ Budget ═══════════════════════════ */

  let budgetRoot = null;
  const openDays = new Set(); // which day rows are expanded (kept across re-renders)

  function budgetItem(row) {
    const b = row.item;
    const found = stopOf(b.stop);
    const who = found && found.stop.who;
    const opt = isOptional(b);
    return h("li", { class: "list-bitem" + (row.total == null ? " is-unknown" : "") + (opt ? " is-optional" : "") },
      h("span", { class: "list-bitem-text" },
        h("span", { class: "list-bitem-name" }, b.title,
          who ? h("span", { class: "list-bitem-who" }, whoChip(who)) : null,
          opt && !/optional/i.test(b.title) ? h("span", { class: "tag" }, "Optional") : null),
        row.total == null
          ? h("span", { class: "list-bitem-sub" }, b.price ? `Price unknown: ${b.price}` : "Price unknown")
          : perText(b) && h("span", { class: "list-bitem-sub price" }, perText(b))),
      row.total == null
        ? h("span", { class: "list-bitem-amount list-bitem-q" }, "Not priced")
        : amount(row.total, b.estimate, "list-bitem-amount"));
  }

  /** a buy item that's only for an optional stop (or marked optional itself) */
  function isOptional(b) {
    if (!b) return false;
    if (b.optional === true) return true;
    if (b.optional === false) return false;
    const found = stopOf(b.stop);
    if (found && found.stop.optional) return true;
    return /\(optional\b|\boptional\)/i.test(String(b.title || ""));
  }
  /** CZK of a day's total that is optional */
  function optionalTotal(d) {
    return d.items.reduce((sum, r) => sum + (r.total != null && isOptional(r.item) ? r.total : 0), 0);
  }

  function budgetDay(key, title, d) {
    const id = "list-budget-" + key;
    const opt = optionalTotal(d);
    const det = h("details", { class: "list-bday", id, "data-day": key, open: openDays.has(key) || null },
      h("summary", { class: "list-bday-sum" },
        h("span", { class: "list-bday-text" },
          h("span", { class: "list-bday-title" }, title),
          h("span", { class: "list-bday-sub" },
            [d.items.length === 1 ? "1 item" : `${d.items.length} items`, d.unknown ? `${d.unknown} not priced yet` : null]
              .filter(Boolean).join(", ")),
          opt > 0 && h("span", { class: "list-bday-opt" }, "incl. ", h("span", { class: "price" }, czk(opt)), " optional")),
        h("span", { class: "list-bday-total" },
          d.items.length && d.unknown === d.items.length
            ? h("span", { class: "list-bday-q" }, "Not priced")
            : amount(d.total, d.estimate)),
        glyph("chevron-down", "\u25be")),
      h("ul", { class: "list-bitems" }, d.items.map(budgetItem)));
    det.addEventListener("toggle", () => {
      if (det.open) openDays.add(key); else openDays.delete(key);
    });
    return det;
  }

  function renderBudget() {
    if (!budgetRoot) return;
    const days = buyDates().map((date) => ({ date, d: Trip.budget.day(date) }))
      .filter((x) => x.d.items.length);
    const trip = Trip.budget.day(null);

    let grand = 0, est = false, unknown = 0, optional = 0;
    for (const x of days.map((x) => x.d).concat(trip)) {
      grand += x.total;
      est = est || x.estimate;
      unknown += x.unknown;
      optional += optionalTotal(x);
    }
    const unknownItems = days.map((x) => x.d).concat(trip)
      .flatMap((x) => x.items.filter((r) => r.total == null).map((r) => r.item));

    budgetRoot.replaceChildren(h("div", { class: "list-wrap" },
      h("h2", { class: "list-title" }, "Budget"),
      h("div", { class: "list-grand" },
        h("p", { class: "list-grand-label" }, "Whole trip, for the two of you"),
        h("p", { class: "list-grand-total" }, amount(grand, est)),
        optional > 0 && h("p", { class: "list-grand-opt" }, "incl. ", h("span", { class: "price" }, czk(optional)),
          " optional (skip those and it's ", h("span", { class: "price" }, czk(grand - optional)), ")"),
        h("p", { class: "list-grand-note" },
          est ? [h("span", { class: "est", "aria-hidden": "true" }, "\u2248"), " means the total includes estimated prices."] : "Every price here is confirmed.",
          unknown ? ` ${unknown} ${unknown === 1 ? "item has" : "items have"} no price yet and ${unknown === 1 ? "isn't" : "aren't"} counted.` : null)),
      h("section", { class: "list-group", "aria-labelledby": "list-budget-days" },
        h("h3", { class: "list-group-title", id: "list-budget-days" }, h("span", null, "By day")),
        h("div", { class: "list-bdays" },
          days.map((x) => budgetDay(x.date, shortDate(x.date), x.d)),
          trip.items.length ? budgetDay("trip", "Any day", trip) : null)),
      unknownItems.length ? h("section", { class: "list-group", "aria-labelledby": "list-budget-unknown" },
        h("h3", { class: "list-group-title", id: "list-budget-unknown" }, h("span", null, "Not priced yet")),
        h("ul", { class: "list-unknowns" }, unknownItems.map((b) =>
          h("li", { class: "list-unknown" },
            h("span", { class: "list-unknown-name" }, b.title),
            h("span", { class: "list-unknown-price" }, b.price || "Price at the door"))))) : null,
      h("p", { class: "list-budget-foot" },
        "Covers only the tickets and items in the To buy list. Meals, drinks, taxis and shopping aren't counted unless they're listed there.")));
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

  /* ═══════════════════════════ reveal ═══════════════════════════ */

  const reduceMotion = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /** switch to a view and bring one booking / buy item into view, briefly marked */
  function reveal(view, id) {
    Trip.setView(view);
    const root = view === "book" ? bookRoot : view === "buy" ? buyRoot : null;
    if (!root || !id) return;
    requestAnimationFrame(() => {
      const el = root.querySelector(`[data-${view}="${CSS.escape(id)}"]`);
      if (!el) return;
      const det = el.closest("details");
      if (det && !det.open) det.open = true;
      el.scrollIntoView({ block: "center", behavior: reduceMotion() ? "auto" : "smooth" });
      el.classList.remove("is-revealed");
      void el.offsetWidth;
      el.classList.add("is-revealed");
      setTimeout(() => el.classList.remove("is-revealed"), 1600);
      const input = el.querySelector(".list-check-input");
      if (input) input.focus({ preventScroll: true });
    });
  }

  Trip.Lists = {
    reveal,
    init() {
      const safely = (name, fn) => {
        try { fn(); } catch (err) { console.error(`[Lists] ${name} failed`, err); }
      };
      bookRoot = document.getElementById("book");
      buyRoot = document.getElementById("buy");
      budgetRoot = document.getElementById("budget");
      safely("book", renderBook);
      safely("buy", renderBuy);
      safely("budget", renderBudget);
      const tips = document.getElementById("tips");
      if (tips) safely("tips", () => buildTips(tips));

      Trip.on("booking:change", () => safely("book", renderBook));
      Trip.on("flight:change", () => safely("book", renderBook));
      Trip.on("buy:change", () => safely("buy", renderBuy));
      window.addEventListener("storage", (e) => {
        if (e.key == null || e.key === "prague26:booked" || e.key === "prague26:flight") safely("book", renderBook);
        if (e.key == null || e.key === "prague26:bought") safely("buy", renderBuy);
      });
    },
  };
})();
