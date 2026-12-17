/*
  now.js: the "Now / Next" card, drawn as a Prague enamel street-name plate,
  and the ONLY owner of navigator.geolocation (emits Trip.setPosition / Trip.setPositionStatus).
  Always about TODAY in Prague time (Trip.time.now()), never the selected day tab.
*/
(function () {
  "use strict";
  const Trip = window.Trip;
  if (!Trip) return;
  const h = Trip.h;

  const NEAR_M = 40;           // closer than this to the stop: "You’re here"
  const FAR_M = 1500;          // further than this: tram or taxi instead of a walk time
  const TRANSIT_MIN_M = 500;   // tram/taxi stops closer than this still get a walk time
  const MOVE_M = 10;           // emit a new position if moved more than this...
  const EMIT_MS = 15000;       // ...or this much time has passed
  const TICK_MS = 30000;
  const GEO_OPTS = { enableHighAccuracy: true, maximumAge: 15000, timeout: 20000 };
  const OPTED_IN = "now:geo-opted-in";

  const motionQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  const reducedMotion = () => !!(motionQuery && motionQuery.matches);

  let host = null;       // #now-card
  let slot = null;       // where the plate is rendered
  let live = null;       // polite live region (persistent)
  let lastHtml = "";
  let lastKey = null;    // "id|state" of the last emitted target
  let current = null;    // {stop, state} or null
  let animateNext = false;
  let editingFlight = false;
  let lastDoneAt = 0;    // guards against a double tap marking two stops done

  /* ── small helpers ─────────────────────────────────────────── */
  const ico = (name, cls) =>
    h("span", { class: "now-ico" + (cls ? " " + cls : ""), "aria-hidden": "true", html: Trip.icon(name) });
  const sortKey = (s) => {
    const m = Trip.stopSortMinutes(s);
    return m == null ? 1e6 : m;
  };
  const ordered = (day) => day.stops.slice().sort((a, b) => sortKey(a) - sortKey(b));
  const firstOpen = (day) => ordered(day).find((s) => !Trip.store.isDone(s.id)) || null;
  /**
   * First not-done stop of the day, starting from the current time slot: once a later stop's time
   * has come, earlier stops nobody marked done count as passed, so a forgotten "Done" never pins
   * the card to the morning. Before the first stop's time this is simply the first not-done stop.
   */
  function openFromSlot(day, minutes) {
    const list = ordered(day);
    let from = 0;
    list.forEach((s, i) => { if (sortKey(s) <= minutes) from = i; });
    return list.slice(from).find((s) => !Trip.store.isDone(s.id)) || null;
  }
  const weekday = (date) => Trip.fmt.longDate(date).split(" ")[0];
  function dayDiff(a, b) {
    const [y1, m1, d1] = a.split("-").map(Number);
    const [y2, m2, d2] = b.split("-").map(Number);
    return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 864e5);
  }

  /* ── what is the target right now? ─────────────────────────── */
  function compute() {
    const now = Trip.time.now();
    const days = Trip.days || [];
    if (!days.length) return { kind: "after", now, state: null };
    const first = days[0];
    const last = days[days.length - 1];

    if (now.date < first.date) {
      const stop = firstOpen(first) || ordered(first)[0] || null;
      return { kind: "before", now, day: first, stop, state: stop ? "next" : null };
    }
    if (now.date > last.date) return { kind: "after", now, state: null };

    const day = Trip.getDay(now.date);
    const stop = day ? openFromSlot(day, now.minutes) : null;
    if (!stop) {
      const nextDay = days.find((d) => d.date > now.date) || null;
      return { kind: "done", now, day, nextDay, nextStop: nextDay ? ordered(nextDay)[0] || null : null, state: null };
    }
    const m = sortKey(stop);
    return { kind: "trip", now, day, stop, state: now.minutes >= m ? "now" : "next", until: m - now.minutes };
  }

  /* ── distance line ─────────────────────────────────────────── */
  function origin() {
    const p = Trip.state.position;
    if (p && Number.isFinite(p.lat) && Number.isFinite(p.lng)) return { lat: p.lat, lng: p.lng, mine: true };
    return { lat: Trip.home.lat, lng: Trip.home.lng, mine: false };
  }

  function distanceInfo(stop) {
    const o = origin();
    const pt = Trip.point(stop);
    if (!pt || !Number.isFinite(pt.lat) || !Number.isFinite(pt.lng)) return null;
    const d = Trip.geo.distance(o, pt);
    const home = !!stop.home;

    if (o.mine && d < NEAR_M) {
      return { icon: home ? "home" : "location", text: home ? "You’re at the apartment" : "You’re here" };
    }
    if (!o.mine && home) return { icon: "home", text: `The apartment, ${Trip.home.address}` };

    const dist = Trip.fmt.distance(d);
    const where = o.mine ? (home ? `The apartment is ${dist} away` : `${dist} away`) : `${dist} from the apartment`;
    const transit = stop.mode === "tram" || stop.mode === "taxi";
    if ((transit && d >= TRANSIT_MIN_M) || d > FAR_M) {
      const how = stop.mode === "tram" ? "take a tram" : stop.mode === "taxi" ? "take a taxi" : "take a tram or taxi";
      return { icon: stop.mode === "tram" ? "tram" : "taxi", text: `${where}, ${how}` };
    }
    return { icon: "walk", text: `${where}, about ${Trip.fmt.minutes(Trip.geo.walkMinutes(d))} walk` };
  }

  /* ── building blocks ───────────────────────────────────────── */
  function top(district, corner) {
    return h("div", { class: "now-top" },
      h("span", { class: "now-district" }, district || "Praha"),
      corner || h("span", { class: "now-time now-time--empty" }));
  }

  function timeCorner(main, small, quiet) {
    return h("p", { class: "now-time" + (quiet ? " now-time--small" : "") },
      small ? h("span", { class: "now-time__day" }, small) : null,
      h("span", { class: "now-time__main" }, main));
  }

  /** the stop name, big; tapping it opens the sheet */
  function nameButton(stop) {
    const words = String(stop.name || "").trim().split(/\s+/);
    const lastWord = words.pop() || "";
    return h("h2", { class: "now-name", id: "now-name" },
      h("button", {
        type: "button", class: "now-name__btn", "data-key": "name",
        "aria-label": `${stop.name}, show details`,
        onclick: () => Trip.openStop(stop.id),
      },
        words.length ? words.join(" ") + " " : "",
        h("span", { class: "now-name__last" }, lastWord, ico("chevron-right", "now-name__chev"))));
  }

  function stateLine(key, rest, optional) {
    return h("p", { class: "now-state" },
      h("span", { class: "now-state__key" }, key),
      rest ? h("span", { class: "now-state__rest" }, rest) : null,
      optional ? h("span", { class: "tag now-tag" }, "Optional") : null);
  }

  function distanceLine(stop) {
    const info = distanceInfo(stop);
    return h("p", { class: "now-dist" },
      info ? ico(info.icon) : null,
      h("span", { class: "now-dist__text" }, info ? info.text : ""));
  }

  function navigateButton(stop) {
    return h("a", {
      class: "btn btn--primary now-btn", href: Trip.links.navigate(stop),
      target: "_blank", rel: "noopener", "data-key": "nav",
    }, ico("navigate"), "Navigate");
  }

  function doneButton(stop) {
    return h("button", {
      type: "button", class: "btn btn--secondary now-btn", "data-key": "done",
      "aria-label": `Done: ${stop.name}`,
      onclick: () => markDone(stop),
    }, ico("check"), "Done");
  }

  /** flight stop: ask for the flight time, or say when to leave */
  function flightBlock(stop) {
    const flight = Trip.store.flightTime();
    if (flight && !editingFlight) {
      return h("div", { class: "now-flight now-flight--set" },
        h("p", { class: "now-flight__text" },
          ico("plane"), `Leave by ${Trip.stopTime(stop)} (${Trip.leaveBefore(stop) / 60} h before your ${flight} flight)`),
        h("button", {
          type: "button", class: "btn btn--ghost now-flight__change", "data-key": "flight-change",
          onclick: () => { editingFlight = true; render(true); focusKey("flight-input"); },
        }, "Change flight time"));
    }
    const input = h("input", {
      type: "time", class: "now-flight__input", id: "now-flight-time", "data-key": "flight-input",
      value: flight || "", required: true,
    });
    const save = () => {
      const v = input.value;
      if (!/^\d{2}:\d{2}$/.test(v)) { input.focus(); return; }
      editingFlight = false;
      if (v !== Trip.store.flightTime()) Trip.store.setFlightTime(v);
      else render(true);
    };
    return h("form", {
      class: "now-flight", novalidate: true,
      onsubmit: (e) => { e.preventDefault(); save(); },
    },
      h("label", { class: "now-flight__label", for: "now-flight-time" }, ico("plane"), "Flight departs at"),
      h("div", { class: "now-flight__row" },
        input,
        h("button", { type: "submit", class: "btn btn--secondary now-flight__save", "data-key": "flight-save" }, "Save")),
      h("p", { class: "now-flight__hint" }, `We’ll show when to leave: ${Trip.leaveBefore(stop) / 60} hours before.`));
  }

  /** location status row (reserved height, so nothing jumps) */
  function locationRow() {
    const status = Trip.state.positionStatus;
    const has = !!Trip.state.position;
    const row = (icon, text, button) =>
      h("div", { class: "now-loc" }, icon ? ico(icon) : null,
        text ? h("span", { class: "now-loc__text" }, text) : null, button || null);

    if (status === "watching" && has) return row("location", "Distances from your location");
    if (status === "watching") return row("location", "Finding your location…");
    if (status === "denied") {
      return row("location-off",
        "Location is off, so distances are from the apartment. To turn it on: browser settings → Site settings → Location.");
    }
    if (status === "unavailable") return row("location-off", "Location needs the https link. Distances are from the apartment.");
    if (status === "error") {
      return row("location-off", "Couldn’t find you, so distances are from the apartment.",
        h("button", { type: "button", class: "btn btn--ghost now-loc__btn", "data-key": "loc", onclick: () => Geo.request(true) },
          "Try again"));
    }
    if (status === "prompt") {
      return row(null, null,
        h("button", { type: "button", class: "btn btn--ghost now-loc__btn", "data-key": "loc", onclick: () => Geo.request(true) },
          ico("location"), "Use my location"));
    }
    return row(null, null); // idle: still checking permission
  }

  /* ── the plate, per kind ───────────────────────────────────── */
  function buildTrip(vm) {
    const stop = vm.stop;
    const flightUnset = stop.flight && Trip.stopMinutes(stop) == null;
    const corner = flightUnset
      ? h("p", { class: "now-time now-time--icon" }, ico("plane"), h("span", { class: "sr-only" }, "Flight day"))
      : timeCorner(stop.label || Trip.stopTime(stop) || "");

    let key = vm.state === "now" ? "Now" : "Next";
    let rest = "";
    const t = Trip.stopTime(stop);
    if (stop.label && t) {
      rest = vm.state === "now" ? `from about ${t}` : `from about ${t} (in ${Trip.fmt.minutes(vm.until)})`;
      key += ",";
    } else if (vm.state === "next" && !flightUnset) {
      key += ",";
      rest = `in ${Trip.fmt.minutes(vm.until)}`;
    }

    return [
      top(stop.district, corner),
      nameButton(stop),
      stateLine(key, rest, stop.optional),
      stop.flight ? flightBlock(stop) : null,
      distanceLine(stop),
      h("div", { class: "now-actions" }, navigateButton(stop), doneButton(stop)),
      locationRow(),
    ];
  }

  function buildBefore(vm) {
    const stop = vm.stop;
    const days = dayDiff(vm.now.date, vm.day.date);
    const t = Trip.stopTimeLabel(stop);
    const when = days === 1 ? "tomorrow" : weekday(vm.day.date);
    const rest = /^\d/.test(t) ? `${when} at ${t}` : `${when}, ${t.toLowerCase()}`;
    return [
      top(stop.district, timeCorner(stop.label || Trip.stopTime(stop) || "", vm.day.tab)),
      nameButton(stop),
      stateLine("Next,", rest, stop.optional),
      h("p", { class: "now-note" }, `Trip starts ${Trip.fmt.longDate(vm.day.date)}`),
      stop.flight ? flightBlock(stop) : null,
      distanceLine(stop),
      h("div", { class: "now-actions now-actions--single" }, navigateButton(stop)),
      locationRow(),
    ];
  }

  function buildDone(vm) {
    const district = (vm.day && vm.day.stops[0] && vm.day.stops[0].district) || "Praha";
    const parts = [
      top(district, vm.day ? timeCorner(vm.day.tab, null, true) : null),
      h("h2", { class: "now-name now-name--static", id: "now-name" }, "That’s everything for today"),
    ];
    if (vm.nextStop) {
      const s = vm.nextStop;
      const when = dayDiff(vm.now.date, vm.nextDay.date) === 1 ? "Tomorrow" : weekday(vm.nextDay.date);
      parts.push(h("button", {
        type: "button", class: "now-tomorrow", "data-key": "tomorrow",
        onclick: () => Trip.openStop(s.id),
      },
        h("span", { class: "now-tomorrow__when" }, `${when} starts with`),
        h("span", { class: "now-tomorrow__name" }, s.name),
        h("span", { class: "now-tomorrow__time" }, Trip.stopTimeLabel(s)),
        ico("chevron-right", "now-tomorrow__chev")));
    } else {
      const flying = vm.day && vm.day.stops.some((s) => s.flight);
      parts.push(h("p", { class: "now-note now-note--big" },
        flying ? "Have a good flight home." : "That was the last day of the trip."));
    }
    return parts;
  }

  function buildAfter() {
    return [
      top("Praha", null),
      h("h2", { class: "now-name now-name--static", id: "now-name" }, "Na shledanou, Praha"),
      h("p", { class: "now-note now-note--big" }, "That was the trip. We hope Prague was good to you both."),
    ];
  }

  function build(vm) {
    const kids =
      vm.kind === "trip" ? buildTrip(vm)
      : vm.kind === "before" && vm.stop ? buildBefore(vm)
      : vm.kind === "done" ? buildDone(vm)
      : buildAfter(vm);
    const mod = vm.kind === "trip" || vm.kind === "before" ? vm.state : vm.kind;
    return h("section", { class: `now-plate now-plate--${mod}`, "aria-labelledby": "now-name", tabindex: "-1" },
      h("div", { class: "now-plate__frame" }, kids));
  }

  /* ── render ────────────────────────────────────────────────── */
  function focusKey(key) {
    if (!slot) return;
    // If that control is gone (e.g. the last Done of the day), keep focus on the card itself.
    const el = slot.querySelector(`[data-key="${key}"]`) || slot.querySelector(".now-plate");
    if (el) el.focus();
  }

  function announce(vm) {
    let msg = "";
    if (vm.kind === "trip") {
      msg = vm.state === "now" ? `Now: ${vm.stop.name}` : `Next: ${vm.stop.name}, in ${Trip.fmt.minutes(vm.until)}`;
    } else if (vm.kind === "before" && vm.stop) msg = `Next: ${vm.stop.name}`;
    else if (vm.kind === "done") msg = "That’s everything for today";
    else msg = "The trip is over";
    if (live && msg) live.textContent = msg;
  }

  function render(force) {
    if (!slot) return;
    // Don't yank the time field away while someone is typing in it.
    const active = document.activeElement;
    if (!force && active && active.classList && active.classList.contains("now-flight__input") && slot.contains(active)) return;

    let vm;
    try {
      vm = compute();
    } catch (err) {
      console.error("[Now] compute failed", err);
      return;
    }
    const target = vm.stop && vm.state ? { stop: vm.stop, state: vm.state } : null;
    current = target;
    const key = target ? `${target.stop.id}|${target.state}` : `|${vm.kind}`;
    const changed = key !== lastKey;

    const plate = build(vm);
    const html = plate.outerHTML;
    if (html !== lastHtml || force) {
      const focused = active && slot.contains(active) ? active.getAttribute("data-key") : null;
      slot.replaceChildren(plate);
      lastHtml = html;
      if (focused) focusKey(focused);
      if (changed && animateNext && lastKey !== null && !reducedMotion() && plate.animate) {
        plate.querySelector(".now-plate__frame").animate(
          [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }],
          { duration: 240, easing: "cubic-bezier(.2,.7,.2,1)" });
      }
    }
    animateNext = false;

    if (changed) {
      const first = lastKey === null;   // the first render is not announced
      lastKey = key;
      if (!first) announce(vm);
      Trip.emit("target:change", { id: target ? target.stop.id : null, state: target ? target.state : null });
    }
  }

  function markDone(stop) {
    if (Date.now() - lastDoneAt < 700) return;
    lastDoneAt = Date.now();
    animateNext = true;
    Trip.store.setDone(stop.id, true);
    Trip.toast(`Marked done: ${stop.name}`, {
      action: "Undo",
      onAction: () => { animateNext = true; Trip.store.setDone(stop.id, false); },
    });
  }

  /* ── geolocation (the only owner of navigator.geolocation) ─── */
  const Geo = (function () {
    let watchId = null;
    let wanted = false;    // the user wants a live position (resume after the page was hidden)
    let fake = null;
    let lastEmit = null;
    let lastEmitAt = 0;

    const supported = () => !!(window.isSecureContext && navigator.geolocation);
    const setStatus = (s) => Trip.setPositionStatus(s);

    function emit(pos) {
      const nowMs = Date.now();
      if (lastEmit && Trip.geo.distance(lastEmit, pos) <= MOVE_M && nowMs - lastEmitAt < EMIT_MS) return;
      lastEmit = pos;
      lastEmitAt = nowMs;
      Trip.setPosition(pos);
    }

    function onFix(p) {
      const c = p.coords;
      if (Trip.state.positionStatus !== "watching") setStatus("watching");
      emit({ lat: c.latitude, lng: c.longitude, accuracy: c.accuracy, ts: p.timestamp || Date.now() });
    }

    function onError(err) {
      if (err && err.code === 1) { // PERMISSION_DENIED
        stop();
        wanted = false;
        setStatus("denied");   // the card explains it; the map's locate button shows its own toast
        return;
      }
      // POSITION_UNAVAILABLE / TIMEOUT: the watch keeps trying; say so only if we have nothing yet.
      if (!Trip.state.position) setStatus("error");
    }

    function start() {
      if (!supported()) { setStatus("unavailable"); return; }
      wanted = true;
      if (watchId != null || document.hidden) return;
      setStatus("watching");
      try {
        watchId = navigator.geolocation.watchPosition(onFix, onError, GEO_OPTS);
      } catch (err) {
        watchId = null;
        setStatus("error");
      }
    }

    function stop() {
      if (watchId != null) {
        try { navigator.geolocation.clearWatch(watchId); } catch (_) { /* ignore */ }
      }
      watchId = null;
    }

    /** a tap: the card's "Use my location" / "Try again", or the map's locate button */
    function request(fromCard) {
      if (fake) {
        setStatus("watching");
        Trip.setPosition({ lat: fake.lat, lng: fake.lng, accuracy: 10, ts: Date.now() });
        return;
      }
      if (!supported()) { setStatus("unavailable"); return; }
      Trip.store.set(OPTED_IN, true);
      if (Trip.state.positionStatus === "error") stop(); // "Try again": start fresh
      if (watchId != null) {
        // Already watching: hand the latest fix out again so the map can centre on it.
        if (Trip.state.position) Trip.setPosition(Object.assign({}, Trip.state.position));
        else setStatus("watching");
        return;
      }
      start();
      if (fromCard) render(true);
    }

    function init() {
      const m = /^\s*(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)\s*$/.exec(Trip.params.get("pos") || "");
      if (m && Math.abs(+m[1]) <= 90 && Math.abs(+m[2]) <= 180) {
        fake = { lat: +m[1], lng: +m[2] };
        setStatus("watching");
        Trip.setPosition({ lat: fake.lat, lng: fake.lng, accuracy: 10, ts: Date.now() });
        return;
      }
      if (!supported()) { setStatus("unavailable"); return; }

      document.addEventListener("visibilitychange", () => {
        if (document.hidden) stop();
        else if (wanted) start();
      });

      const fallback = () => {
        // No Permissions API (older iOS): only start by ourselves if the user opted in before.
        if (Trip.store.get(OPTED_IN, false)) start();
        else setStatus("prompt");
      };
      if (!navigator.permissions || !navigator.permissions.query) { fallback(); return; }
      navigator.permissions.query({ name: "geolocation" }).then((perm) => {
        const apply = () => {
          if (perm.state === "granted") start();
          else if (perm.state === "denied") { stop(); wanted = false; setStatus("denied"); }
          else if (!wanted) setStatus("prompt");
        };
        apply();
        perm.onchange = apply;
      }, fallback);
    }

    return { init, request };
  })();

  /* ── public API ────────────────────────────────────────────── */
  Trip.Now = {
    init() {
      host = document.getElementById("now-card");
      if (host) {
        host.classList.add("now");
        slot = h("div", { class: "now-slot" });
        live = h("div", { class: "sr-only", role: "status", "aria-live": "polite", "aria-atomic": "true" });
        host.replaceChildren(slot, live);
      }

      Trip.on("done:change", () => { animateNext = true; render(); });
      Trip.on("flight:change", () => { editingFlight = false; render(true); });
      Trip.on("position", () => render());
      Trip.on("position:status", () => render());
      Trip.on("day:select", () => {
        render();
        // Timeline re-renders on day:select after us: hand it the current target again.
        setTimeout(() => {
          Trip.emit("target:change", { id: current ? current.stop.id : null, state: current ? current.state : null });
        }, 0);
      });
      Trip.on("position:request", () => Geo.request(false));

      render(true);
      setInterval(() => render(), TICK_MS);
      document.addEventListener("visibilitychange", () => { if (!document.hidden) render(); });

      try {
        Geo.init();
      } catch (err) {
        console.error("[Now] geolocation init failed", err);
      }
    },

    /** {stop, state: "now" | "next"} or null */
    target() {
      return current ? { stop: current.stop, state: current.state } : null;
    },
  };
})();
