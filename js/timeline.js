/*
  timeline.js: the selected day's stops as a transit-line list. Owner: panels (B4).
  Renders into #timeline on day:select, done:change, flight:change, target:change, me:change and booking:change.
  A run of stops that have `who` (a split hour) is drawn as one box with a lane per person.
*/
(function () {
  "use strict";
  const Trip = window.Trip;
  const h = Trip.h;

  const MODE = { walk: "Walk", tram: "Tram", taxi: "Taxi" };

  let root = null;
  let headEl = null;     // title + progress
  let flightEl = null;   // flight time box (kept across re-renders so typing isn't interrupted)
  let flightDate = null;
  let listEl = null;
  let routeEl = null;    // "Day route in Google Maps" (kept across re-renders so <details> stays open)
  let routeOpen = false;
  let target = { id: null, state: null, also: [] };
  let ticked = null;     // id whose toggle was just pressed (for the tick animation)

  function isToday(date) {
    return Trip.time.now().date === date;
  }

  const whoKey = (stop) => (stop && stop.who ? String(stop.who).toLowerCase() : "");
  const me = () => {
    const m = Trip.store.me();
    return m === "adam" || m === "gal" ? m : "both";
  };

  function whoChip(who) {
    const key = String(who).toLowerCase().replace(/[^a-z]/g, "");
    return h("span", { class: "who-chip" + (key ? " who-chip--" + key : "") }, String(who));
  }

  function bookingOf(stop) {
    if (!stop || !stop.booking) return null;
    return (Trip.data.bookings || []).find((b) => b && b.id === stop.booking) || null;
  }

  /** the stop before this one on the same person's path (skips the other person's branch) */
  function prevStop(stop, day) {
    const i = day.stops.indexOf(stop);
    const w = whoKey(stop);
    for (let j = i - 1; j >= 0; j--) {
      const p = day.stops[j];
      const pw = whoKey(p);
      if (pw && w && pw !== w) continue;
      if (pw && !w && !Trip.forMe(p)) continue;
      return p;
    }
    return null;
  }

  /** "Walk 4 min via Široká" from the data, else "Walk, about 4 min" / "Tram" / "Taxi" */
  function legText(stop, day) {
    if (stop.getThere) return stop.getThere;
    const label = MODE[stop.mode] || "Walk";
    if (stop.mode && stop.mode !== "walk") return label;
    const prev = prevStop(stop, day);
    const a = Trip.point(prev || { home: true });
    const b = Trip.point(stop);
    if (!a || !b || !isFinite(a.lat) || !isFinite(b.lat)) return label;
    const m = Trip.geo.distance(a, b);
    if (m < 40) return label;
    return `${label}, about ${Trip.fmt.minutes(Trip.geo.walkMinutes(m))}`;
  }

  /* ── flight time (airport day) ───────────────────────────── */

  function flightStop(day) {
    return day.stops.find((s) => s.flight) || null;
  }

  function leaveText(stop) {
    const t = Trip.stopTime(stop);
    const f = Trip.store.flightTime();
    return t ? `Flight ${f} \u00b7 leave by ${t}` : "Add your flight time (24 h) to see when to leave.";
  }

  /** "HH:MM" 24 h from whatever the time input gives ("14:05", "14:05:00") */
  function hm(v) {
    const m = /^(\d{1,2}):(\d{2})/.exec(v || "");
    return m ? `${m[1].padStart(2, "0")}:${m[2]}` : null;
  }

  /*
    24-hour flight time as two selects (hour, minute). A type="time" input follows the phone's locale
    and shows "02:05 PM" on 12-hour phones, whatever lang says; selects always read 00–23.
  */
  const pad2 = (n) => String(n).padStart(2, "0");
  function timeOptions(sel, values, current, blank) {
    const list = values.slice();
    if (current && !list.includes(current)) list.push(current), list.sort();
    sel.replaceChildren(h("option", { value: "" }, blank), ...list.map((v) => h("option", { value: v }, v)));
    sel.value = current || "";
  }
  function syncFlight() {
    if (!flightEl) return;
    const v = hm(Trip.store.flightTime());
    const [hh, mm] = v ? v.split(":") : ["", ""];
    const hSel = flightEl.querySelector(".tl-flight-h");
    const mSel = flightEl.querySelector(".tl-flight-m");
    if (hSel && document.activeElement !== hSel && hSel.value !== hh) hSel.value = hh;
    if (mSel && document.activeElement !== mSel && mSel.value !== mm) {
      if (mm && !Array.from(mSel.options).some((o) => o.value === mm)) timeOptions(mSel, MINUTES, mm, "mm");
      mSel.value = mm;
    }
  }
  const HOURS = Array.from({ length: 24 }, (_, i) => pad2(i));
  const MINUTES = Array.from({ length: 12 }, (_, i) => pad2(i * 5));

  function buildFlight(day, stop) {
    const v = hm(Trip.store.flightTime());
    const [hh, mm] = v ? v.split(":") : ["", ""];
    const hSel = h("select", { class: "tl-flight-sel tl-flight-h", id: "tl-flight-input", "aria-label": "Flight hour (24 h)", "aria-describedby": "tl-flight-leave" });
    const mSel = h("select", { class: "tl-flight-sel tl-flight-m", "aria-label": "Flight minutes", "aria-describedby": "tl-flight-leave" });
    timeOptions(hSel, HOURS, hh, "hh");
    timeOptions(mSel, MINUTES, mm, "mm");
    const save = () => {
      if (!hSel.value) { mSel.value = ""; Trip.store.setFlightTime(null); return; }
      if (!mSel.value) mSel.value = "00";
      Trip.store.setFlightTime(`${hSel.value}:${mSel.value}`);
    };
    hSel.addEventListener("change", save);
    mSel.addEventListener("change", () => { if (hSel.value) save(); });
    const el = h("div", { class: "tl-flight" },
      h("label", { class: "tl-flight-label", for: "tl-flight-input" },
        h("span", { class: "tl-flight-icon", html: Trip.icon("plane") }), "Flight departs at"),
      h("span", { class: "tl-flight-input", role: "group", "aria-label": "Flight time, 24 hour" },
        hSel, h("span", { class: "tl-flight-colon", "aria-hidden": "true" }, ":"), mSel),
      h("p", { class: "tl-flight-leave", id: "tl-flight-leave", "aria-live": "polite" }, leaveText(stop))
    );
    el.dataset.date = day.date;
    return el;
  }

  function updateFlight(stop) {
    if (!flightEl) return;
    syncFlight();
    const leave = flightEl.querySelector(".tl-flight-leave");
    if (leave) leave.textContent = leaveText(stop);
  }

  /* ── one stop ────────────────────────────────────────────── */

  function openBook(id) {
    if (Trip.Lists && typeof Trip.Lists.reveal === "function") Trip.Lists.reveal("book", id);
    else Trip.setView("book");
  }

  function bookingChip(stop) {
    const b = bookingOf(stop);
    if (!b) return null;
    const booked = Trip.store.isBooked(b.id);
    return h("button", {
      class: "tl-book" + (booked ? " is-booked" : ""), type: "button", "data-id": stop.id, "data-book": b.id,
      "aria-label": booked ? `${b.title}: booked. Open bookings` : `${b.title}: not booked yet. Book now`,
      onclick: () => openBook(b.id),
    },
      h("span", { class: "tl-book-pill" },
        booked && Trip.icon("check") ? h("span", { class: "tl-book-icon", html: Trip.icon("check") }) : null,
        booked ? "Booked" : "Book now"));
  }

  function row(stop, day, today, opts) {
    const other = !!(opts && opts.other);
    const done = Trip.store.isDone(stop.id);
    const isTarget = today && (target.id === stop.id || target.also.includes(stop.id)) &&
      (target.state === "now" || target.state === "next");
    const num = String(Trip.stopNumber(stop));
    const homeIcon = Trip.icon("home");
    const plate = stop.home
      ? h("span", { class: "plate-num plate-num--home" },
          homeIcon
            ? [h("span", { class: "tl-plate-icon", html: homeIcon }), h("span", { class: "sr-only" }, `${num}, the apartment`)]
            : num)
      : h("span", { class: "plate-num" }, num);

    const chip = other ? null : bookingChip(stop);

    const cls = ["tl-row"];
    if (done) cls.push("is-done");
    if (other) cls.push("is-other");
    if (chip) cls.push("has-extra");
    if (isTarget) cls.push("is-target", "is-" + target.state);

    const toggle = h("button", {
      class: "tl-done" + (ticked === stop.id ? " is-ticked" : ""),
      type: "button",
      "data-id": stop.id,
      "aria-pressed": done ? "true" : "false",
      "aria-label": done ? `Mark ${stop.name} not done` : `Mark ${stop.name} done`,
      onclick: () => {
        ticked = stop.id;
        Trip.store.setDone(stop.id, !Trip.store.isDone(stop.id));
      },
    }, h("span", { class: "tl-ring", "aria-hidden": "true" }));

    return h("li", { class: cls.join(" "), "data-id": stop.id },
      h("button", {
        class: "tl-open", type: "button", "data-id": stop.id,
        onclick: () => Trip.openStop(stop.id),
      },
        h("span", { class: "tl-seg", "aria-hidden": "true" }),
        h("span", { class: "tl-rail" }, plate),
        h("span", { class: "tl-main" },
          h("span", { class: "tl-when" },
            h("span", { class: "tl-time" }, Trip.stopTimeLabel(stop)),
            isTarget && h("span", { class: "tl-badge" }, target.state === "now" ? "Now" : "Next"),
            stop.optional && h("span", { class: "tag" }, "Optional"),
            stop.who && h("span", { class: "sr-only" }, `, ${stop.who} only`),
            done && h("span", { class: "sr-only" }, ", done")
          ),
          h("span", { class: "tl-name" }, stop.name),
          !other && stop.summary && h("span", { class: "tl-sum" }, stop.summary),
          !other && stop.price && h("span", { class: "tl-price price" },
            Trip.icon("ticket") ? h("span", { class: "tl-price-icon", html: Trip.icon("ticket") }) : null,
            h("span", null, stop.price))
        ),
        h("span", { class: "tl-leg" },
          h("span", { class: "tl-leg-icon", html: Trip.icon(MODE[stop.mode] ? stop.mode : "walk") }),
          h("span", { class: "tl-leg-text" }, legText(stop, day))
        )
      ),
      toggle,
      chip && h("div", { class: "tl-extra" }, chip)
    );
  }

  /* ── split hour: consecutive stops with `who` ────────────── */

  /** day.stops -> [{stop} | {split: [stops], lanes: [{key, who, stops}], after}] */
  function segments(day) {
    const out = [];
    let cur = null;
    day.stops.forEach((s, i) => {
      if (!s.who) {
        if (cur) cur.after = s;
        cur = null;
        out.push({ stop: s });
        return;
      }
      if (!cur) {
        cur = { split: [], lanes: [], after: null, first: i };
        out.push(cur);
      }
      cur.split.push(s);
      let lane = cur.lanes.find((l) => l.key === whoKey(s));
      if (!lane) cur.lanes.push((lane = { key: whoKey(s), who: String(s.who), stops: [] }));
      lane.stops.push(s);
    });
    return out;
  }

  function splitBlock(seg, day, today) {
    const mine = me();
    const lanes = seg.lanes.slice();
    if (mine !== "both") lanes.sort((a, b) => (b.key === mine) - (a.key === mine));

    const starts = seg.split.map(Trip.stopSortMinutes).filter((m) => m != null);
    const ends = seg.split.map((s) => Trip.stopEndMinutes(s) != null ? Trip.stopEndMinutes(s) : Trip.stopSortMinutes(s))
      .filter((m) => m != null);
    const from = starts.length ? Math.min(...starts) : null;
    const meet = seg.after ? Trip.stopSortMinutes(seg.after) : null;
    const to = meet != null ? meet : (ends.length ? Math.max(...ends) : null);
    const span = from != null && to != null && to > from ? to - from : null;
    const title = span != null && span > 90 ? "Split up" : "Split hour";
    const range = from != null ? (to != null && to > from ? `${Trip.time.fromMinutes(from)}–${Trip.time.fromMinutes(to)}` : Trip.time.fromMinutes(from)) : "";
    const titleId = "tl-split-" + seg.split[0].id;

    const usersIcon = Trip.icon("users");
    return h("li", { class: "tl-split", "aria-labelledby": titleId },
      h("div", { class: "tl-split-box" },
        h("div", { class: "tl-split-head" },
          h("span", { class: "tl-split-icon", "aria-hidden": "true", html: usersIcon || null }),
          h("div", { class: "tl-split-text" },
            h("h3", { class: "tl-split-title", id: titleId },
              h("span", null, title),
              range && h("span", { class: "tl-split-range" }, range)),
            seg.after && h("p", { class: "tl-split-meet" },
              meet != null ? `Meet again at ${Trip.time.fromMinutes(meet)}: ${seg.after.name}` : `Then meet at ${seg.after.name}`))),
        lanes.map((lane) => {
          const other = mine !== "both" && lane.key !== mine;
          return h("div", { class: "tl-lane" + (other ? " is-other" : ""), "data-who": lane.key },
            h("div", { class: "tl-lane-head" },
              h("span", { class: "tl-lane-node", "aria-hidden": "true" }),
              whoChip(lane.who),
              other && h("span", { class: "tl-lane-note" }, "not you")),
            h("ol", { class: "tl-list tl-lane-list", "aria-label": `${lane.who}'s stops` },
              lane.stops.map((s) => row(s, day, today, { other }))));
        })
      )
    );
  }

  /* ── day route in Google Maps ────────────────────────────── */

  const ROUTE_MODE = { walking: ["walk", "Walk"], transit: ["tram", "Tram"], driving: ["taxi", "Taxi"] };

  /** "Table tennis at Infinit Step (Sportcentrum Step)" -> "Table tennis at Infinit Step" */
  function shortName(stop) {
    if (stop.home) return "Home";
    if (stop.short) return stop.short;
    const n = String(stop.name || "").split(/ [–—-] |: |, | \(/)[0].trim();
    return n || stop.name;
  }

  function buildRoute(day) {
    const mine = me();
    const hasSplit = day.stops.some((s) => s.who);
    const stops = day.stops.filter((s) => Trip.forMe(s) && !(mine === "both" && s.who));
    let blocks = [];
    try {
      blocks = Trip.links && Trip.links.routeBlocks ? Trip.links.routeBlocks(stops, { from: Trip.home }) : [];
    } catch (err) {
      console.error("[Timeline] route links failed", err);
    }
    if (!blocks.length) return null;
    const legs = blocks.length === 1 ? "1 leg" : `${blocks.length} legs`;
    const det = h("details", { class: "tl-route", open: routeOpen || null },
      h("summary", { class: "tl-route-sum" },
        h("span", { class: "tl-route-icon", "aria-hidden": "true", html: Trip.icon("map") }),
        h("span", { class: "tl-route-title" }, "Day route in Google Maps"),
        h("span", { class: "tl-route-count" }, `\u00b7 ${legs}`),
        h("span", { class: "tl-route-chev", "aria-hidden": "true" })),
      h("ol", { class: "tl-route-list" }, blocks.map((b, i) => {
        const [icon, label] = ROUTE_MODE[b.mode] || ROUTE_MODE.walking;
        const done = b.stops.every((s) => Trip.store.isDone(s.id));
        const names = b.stops.map(shortName);
        const from = i === 0 ? "Home" : null;
        return h("li", { class: "tl-route-item" + (done ? " is-done" : "") },
          h("a", {
            class: "tl-route-link", href: b.url, target: "_blank", rel: "noopener",
            "aria-label": `${label}${from ? " from home" : ""} to ${names.join(", then ")}${done ? " (done)" : ""}. Opens Google Maps`,
          },
            h("span", { class: "tl-route-mode", html: Trip.icon(icon) }),
            h("span", { class: "tl-route-label" }, label),
            h("span", { class: "tl-route-stops" }, names.join(" \u2192 ")),
            h("span", { class: "tl-route-ext", "aria-hidden": "true", html: Trip.icon("external") })));
      })),
      mine === "both" && hasSplit
        ? h("p", { class: "tl-route-note" }, "Split hour: pick Adam or Gal in the Now card to include your stops.")
        : null);
    det.addEventListener("toggle", () => { routeOpen = det.open; });
    return det;
  }

  /* ── render ──────────────────────────────────────────────── */

  function render() {
    if (!root) return;
    const day = Trip.getDay(Trip.state.date);
    if (!day) {
      root.textContent = "";
      flightEl = headEl = listEl = routeEl = null;
      return;
    }

    // Remember keyboard focus inside the list so re-rendering doesn't drop it.
    const active = document.activeElement;
    let refocus = null;
    if (active && listEl && listEl.contains(active) && active.dataset.id) {
      const cls = ["tl-done", "tl-book", "tl-open"].find((c) => active.classList.contains(c)) || "tl-open";
      refocus = { id: active.dataset.id, cls };
    }

    const today = isToday(day.date);
    const mineStops = day.stops.filter((s) => Trip.forMe(s));
    const total = mineStops.length;
    const doneCount = mineStops.filter((s) => Trip.store.isDone(s.id)).length;

    const newHead = h("div", { class: "tl-head" },
      h("h2", { class: "tl-title" }, "Stops"),
      h("p", { class: "tl-progress" },
        doneCount === total && total > 0 ? `All ${total} done` : `${doneCount} of ${total} done`)
    );

    const fStop = flightStop(day);
    if (!fStop) {
      if (flightEl) flightEl.remove();
      flightEl = null;
      flightDate = null;
    } else if (!flightEl || flightDate !== day.date || !root.contains(flightEl)) {
      flightEl = buildFlight(day, fStop);
      flightDate = day.date;
    } else {
      updateFlight(fStop);
    }

    const segs = segments(day);
    const newList = h("ol", { class: "tl-list", "aria-label": `Stops for ${Trip.fmt.longDate(day.date)}` },
      segs.map((seg, i) => {
        if (seg.stop) return row(seg.stop, day, today);
        const el = splitBlock(seg, day, today);
        if (i === 0) el.classList.add("is-first");
        if (i === segs.length - 1) el.classList.add("is-last");
        return el;
      }));

    // keep keyboard focus on a route link across a re-render
    let routeFocus = null;
    if (routeEl && active && routeEl.contains(active)) {
      routeFocus = active.classList.contains("tl-route-sum") ? -1
        : Array.from(routeEl.querySelectorAll(".tl-route-link")).indexOf(active);
    }
    const newRoute = buildRoute(day);

    if (flightEl && flightEl.parentNode === root && headEl && headEl.parentNode === root && listEl && listEl.parentNode === root) {
      // same day with a flight box: swap the other parts around it so the time input keeps focus
      root.replaceChild(newHead, headEl);
      if (routeEl && routeEl.parentNode === root) {
        if (newRoute) root.replaceChild(newRoute, routeEl); else routeEl.remove();
      } else if (newRoute) {
        root.insertBefore(newRoute, flightEl);
      }
      root.replaceChild(newList, listEl);
    } else {
      root.replaceChildren(...[newHead, newRoute, flightEl, newList].filter(Boolean));
    }
    routeEl = newRoute;
    if (routeEl && routeFocus != null) {
      const el = routeFocus === -1 ? routeEl.querySelector(".tl-route-sum") : routeEl.querySelectorAll(".tl-route-link")[routeFocus];
      if (el) el.focus({ preventScroll: true });
    }
    headEl = newHead;
    listEl = newList;
    root.dataset.date = day.date;
    root.dataset.me = me();

    if (refocus) {
      const el = listEl.querySelector(`.${refocus.cls}[data-id="${CSS.escape(refocus.id)}"]`);
      if (el) el.focus({ preventScroll: true });
    }
    ticked = null;
  }

  Trip.Timeline = {
    init() {
      root = document.getElementById("timeline");
      if (!root) return;
      root.classList.add("tl");
      Trip.on("day:select", render);
      Trip.on("done:change", render);
      Trip.on("flight:change", render);
      Trip.on("me:change", render);
      Trip.on("booking:change", render);
      Trip.on("target:change", (d) => {
        const also = (d && Array.isArray(d.also) ? d.also : [])
          .map((x) => (x && typeof x === "object" ? (x.stop ? x.stop.id : x.id) : x)).filter(Boolean);
        const next = { id: (d && d.id) || null, state: (d && d.state) || null, also };
        if (next.id === target.id && next.state === target.state && next.also.join() === target.also.join()) return;
        target = next;
        render();
      });
      // another tab of the app changed done / booked / who
      window.addEventListener("storage", (e) => {
        if (e.key == null || /^prague26:(done|booked|me|flight)$/.test(e.key)) render();
      });
      if (Trip.state.date) render();
    },
  };
})();
