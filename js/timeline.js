/*
  timeline.js: the selected day's stops as a transit-line list. Owner: A4 (panels).
  Renders into #timeline on day:select, done:change, flight:change and target:change.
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

  /** "Walk 4 min via Široká" from the data, else "Walk, about 4 min" / "Tram" / "Taxi" */
  function legText(stop, day) {
    if (stop.getThere) return stop.getThere;
    const label = MODE[stop.mode] || "Walk";
    if (stop.mode && stop.mode !== "walk") return label;
    const i = day.stops.indexOf(stop);
    const a = i > 0 ? Trip.point(day.stops[i - 1]) : Trip.point({ home: true });
    const b = Trip.point(stop);
    if (!a || !b || !isFinite(a.lat) || !isFinite(b.lat)) return label;
    const m = Trip.geo.distance(a, b);
    if (m < 40) return label;
    return `${label}, about ${Trip.fmt.minutes(Trip.geo.walkMinutes(m))}`;
  }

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

  function row(stop, day, today) {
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

    const cls = ["tl-row"];
    if (done) cls.push("is-done");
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
            done && h("span", { class: "sr-only" }, ", done")
          ),
          h("span", { class: "tl-name" }, stop.name),
          stop.summary && h("span", { class: "tl-sum" }, stop.summary)
        ),
        h("span", { class: "tl-leg" },
          h("span", { class: "tl-leg-icon", html: Trip.icon(MODE[stop.mode] ? stop.mode : "walk") }),
          h("span", { class: "tl-leg-text" }, legText(stop, day))
        )
      ),
      toggle
    );
  }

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
      refocus = { id: active.dataset.id, cls: active.classList.contains("tl-done") ? "tl-done" : "tl-open" };
    }

    const today = isToday(day.date);
    const total = day.stops.length;
    const doneCount = day.stops.filter((s) => Trip.store.isDone(s.id)).length;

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

    const newList = h("ol", { class: "tl-list", "aria-label": `Stops for ${Trip.fmt.longDate(day.date)}` },
      day.stops.map((s) => row(s, day, today)));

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
      Trip.on("target:change", (d) => {
        const next = { id: (d && d.id) || null, state: (d && d.state) || null };
        if (next.id === target.id && next.state === target.state) return;
        target = next;
        render();
      });
      if (Trip.state.date) render();
    },
  };
})();
