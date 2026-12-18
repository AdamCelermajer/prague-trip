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
  let target = { id: null, state: null };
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
    return t ? `Leave by ${t}` : "Add your flight time to see when to leave.";
  }

  function buildFlight(day, stop) {
    const input = h("input", {
      class: "tl-flight-input", id: "tl-flight-input", type: "time",
      value: Trip.store.flightTime() || "",
      onchange: (e) => Trip.store.setFlightTime(e.target.value || null),
    });
    const el = h("div", { class: "tl-flight" },
      h("label", { class: "tl-flight-label", for: "tl-flight-input" },
        h("span", { class: "tl-flight-icon", html: Trip.icon("plane") }), "Flight departs at"),
      input,
      h("p", { class: "tl-flight-leave", "aria-live": "polite" }, leaveText(stop))
    );
    el.dataset.date = day.date;
    return el;
  }

  function updateFlight(stop) {
    if (!flightEl) return;
    const input = flightEl.querySelector(".tl-flight-input");
    const v = Trip.store.flightTime() || "";
    if (input && document.activeElement !== input && input.value !== v) input.value = v;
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
    const isTarget = today && target.id === stop.id && (target.state === "now" || target.state === "next");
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

  /* ── render ──────────────────────────────────────────────── */

  function render() {
    if (!root) return;
    const day = Trip.getDay(Trip.state.date);
    if (!day) {
      root.textContent = "";
      flightEl = headEl = listEl = null;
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

    if (flightEl && flightEl.parentNode === root && headEl && headEl.parentNode === root && listEl && listEl.parentNode === root) {
      // same day with a flight box: swap head and list around it so the time input keeps focus
      root.replaceChild(newHead, headEl);
      root.replaceChild(newList, listEl);
    } else {
      root.replaceChildren(...[newHead, flightEl, newList].filter(Boolean));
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
        const next = { id: (d && d.id) || null, state: (d && d.state) || null };
        if (next.id === target.id && next.state === target.state) return;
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
