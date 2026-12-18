/*
  now.js: the "Now / Next" card, drawn as a Prague enamel street-name plate,
  and the ONLY owner of navigator.geolocation (emits Trip.setPosition / Trip.setPositionStatus).
  Always about TODAY in Prague time (Trip.time.now()), never the selected day tab.

  - Before the trip: the first stop ("First stop, tomorrow at 10:30"); after it: a goodbye.
  - Who: "Who's using this phone? Both / Adam / Gal" (Trip.store.setMe) skips the other person's
    stops. On "both" during a split hour the card shows one person's stop and, below it, the
    other's ("Gal, 13:45 / Lucerna passage") with its own Navigate.
  - Time ranges: "Now, until 17:00"; a range is over once its end passes.
  - "Then" row: what follows the current stop, 15 min ahead (30 for a tram or taxi ride).
  - "Not booked yet" (stop.booking not ticked) opens the Book view.
  - Emits target:change {id, state, also: [ids]} (also = the other person's stop during a split).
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
  let lastDoneAt = 0;    // guards against a double tap marking two stops done

  /* ── small helpers ─────────────────────────────────────────── */
  const ico = (name, cls) =>
    h("span", { class: "now-ico" + (cls ? " " + cls : ""), "aria-hidden": "true", html: Trip.icon(name) });
  const sortKey = (s) => {
    const m = Trip.stopSortMinutes(s);
    return m == null ? 1e6 : m;
  };
  const ordered = (day) => day.stops.slice().sort((a, b) => sortKey(a) - sortKey(b));
  /** end of a time range in minutes ("15:00–17:00" -> 1020), or null */
  const endMinutes = (s) => {
    const e = Trip.stopEndMinutes ? Trip.stopEndMinutes(s) : Trip.time.toMinutes(s.end);
    return e != null && e > sortKey(s) ? e : null;
  };
  const weekday = (date) => Trip.fmt.longDate(date).split(" ")[0];
  function dayDiff(a, b) {
    const [y1, m1, d1] = a.split("-").map(Number);
    const [y2, m2, d2] = b.split("-").map(Number);
    return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 864e5);
  }

  /* ── who: whose phone this is, and the split hour ──────────── */
  const ME_OPTIONS = [["both", "Both"], ["adam", "Adam"], ["gal", "Gal"]];
  const PEOPLE = ["adam", "gal"];
  const whoKey = (s) => (s && s.who ? String(s.who).trim().toLowerCase() : "");
  const whoName = (key) => (key ? key.charAt(0).toUpperCase() + key.slice(1) : "");
  function me() {
    let m = "both";
    try { m = Trip.store.me ? Trip.store.me() : "both"; } catch (_) { /* old core: everyone */ }
    return ME_OPTIONS.some((o) => o[0] === m) ? m : "both";
  }
  /** is this stop on this person's plan? ("both" = everything) */
  const forPerson = (s, person) => !s.who || person === "both" || whoKey(s) === person;
  const dayHasWho = (day) => !!(day && day.stops.some((s) => s.who));

  /**
   * The plans to follow on a day. One list normally (filtered to this phone's person); while the
   * phone is set to "both" and the day splits up, one list per person, so a split hour isn't read
   * as one long chain of stops (Gal's 14:10 must not make Adam's 13:45 count as passed).
   */
  function tracks(day) {
    const list = ordered(day);
    const m = me();
    if (m !== "both") return [{ person: m, stops: list.filter((s) => forPerson(s, m)) }];
    if (!list.some((s) => s.who)) return [{ person: "", stops: list }];
    return PEOPLE.map((p) => ({ person: p, stops: list.filter((s) => forPerson(s, p)) }));
  }

  /**
   * First open stop of a plan, starting from the current time slot: once a later stop's time has
   * come, earlier stops nobody marked done count as passed, so a forgotten "Done" never pins the
   * card to the morning. A stop with an end time ("15:00–17:00") is over once that time passes.
   * Before the first stop's time (or minutes = -1) this is simply the first not-done stop.
   */
  function openFrom(list, minutes) {
    let from = 0;
    list.forEach((s, i) => { if (sortKey(s) <= minutes) from = i; });
    return list.slice(from).find((s) => {
      if (Trip.store.isDone(s.id)) return false;
      const e = endMinutes(s);
      return e == null || minutes < e;
    }) || null;
  }

  /**
   * {main, also, then}, each {stop, person}: the target; the other person's stop during a split hour
   * (phone set to "both"); and the stop(s) right after the target, for the "Then" heads-up.
   */
  function pick(day, minutes) {
    const per = tracks(day).map((t) => ({ t, s: openFrom(t.stops, minutes) }));
    const found = new Map();
    for (const { t, s } of per) {
      if (s && !found.has(s.id)) found.set(s.id, { stop: s, person: whoKey(s) || t.person });
    }
    const pos = (s) => day.stops.indexOf(s);
    const list = [...found.values()].sort((a, b) => sortKey(a.stop) - sortKey(b.stop) || pos(a.stop) - pos(b.stop));
    const main = list[0] || null;

    const then = new Map();
    if (main) {
      for (const { t, s } of per) {
        if (!s || s.id !== main.stop.id) continue;
        const n = t.stops.slice(t.stops.indexOf(s) + 1).find((x) => !Trip.store.isDone(x.id));
        if (n && !then.has(n.id)) then.set(n.id, { stop: n, person: whoKey(n) });
      }
    }
    return { main, also: list.slice(1), then: [...then.values()] };
  }
  /** minutes ahead that the following stop gets a "Then" row (more for a tram or taxi ride) */
  const leadMinutes = (s) => (s.mode === "tram" || s.mode === "taxi" ? 30 : 15);
  /** a day's first stop for this phone (done or not) */
  const firstMine = (day) => ordered(day).find((s) => forPerson(s, me())) || null;

  /* ── what is the target right now? ─────────────────────────── */
  function compute() {
    const now = Trip.time.now();
    const days = Trip.days || [];
    if (!days.length) return { kind: "after", now, state: null };
    const first = days[0];
    const last = days[days.length - 1];

    if (now.date < first.date) {
      const p = pick(first, -1);
      const stop = p.main ? p.main.stop : firstMine(first);
      return { kind: "before", now, day: first, stop, also: p.main ? p.also : [], state: stop ? "next" : null };
    }
    if (now.date > last.date) return { kind: "after", now, state: null };

    const day = Trip.getDay(now.date);
    const p = day ? pick(day, now.minutes) : { main: null, also: [] };
    if (!p.main) {
      const nextDay = days.find((d) => d.date > now.date) || null;
      const np = nextDay ? pick(nextDay, -1) : null;
      const nextStop = np && np.main ? np.main.stop : nextDay ? firstMine(nextDay) : null;
      return { kind: "done", now, day, nextDay, nextStop, state: null };
    }
    const stop = p.main.stop;
    const m = sortKey(stop);
    const state = now.minutes >= m ? "now" : "next";
    // While at a stop, a heads-up for what follows soon ("Then, 19:00: Dinner at Linh"); not during a split.
    const then = state === "now" && !p.also.length
      ? p.then.filter((t) => sortKey(t.stop) - now.minutes <= leadMinutes(t.stop))
      : [];
    return { kind: "trip", now, day, stop, also: p.also, then, state, until: m - now.minutes };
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

  function timeCorner(main, small, quiet, end) {
    return h("p", { class: "now-time" + (quiet ? " now-time--small" : "") },
      small ? h("span", { class: "now-time__day" }, small) : null,
      h("span", { class: "now-time__main" }, main, end ? h("span", { class: "now-time__end" }, `–${end}`) : null));
  }

  /** the stop's time for the corner: "10:30", "15:00–17:00" (end smaller) or "Evening" */
  function stopCorner(stop, small) {
    const t = Trip.stopTime(stop);
    if (stop.label || !t) return timeCorner(stop.label || t || "", small);
    return timeCorner(t, small, false, endMinutes(stop) != null ? stop.end : null);
  }

  /** "Adam" / "Gal" chip (shared .who-chip from base.css) */
  function whoChip(key) {
    const known = PEOPLE.includes(key);
    return h("span", { class: "who-chip now-chip" + (known ? ` who-chip--${key}` : "") }, whoName(key));
  }

  /** small "Not booked yet" link to the Book view, if the stop's booking isn't ticked */
  function bookingLink(stop, dataKey) {
    if (!stop.booking || !Trip.store.isBooked || Trip.store.isBooked(stop.booking)) return null;
    const b = (Trip.data.bookings || []).find((x) => x.id === stop.booking);
    if (!b) return null;
    return h("p", { class: "now-book" },
      h("button", {
        type: "button", class: "now-book__btn", "data-key": dataKey || "book",
        "aria-label": `Not booked yet: ${b.title || stop.name}. Open Book`,
        onclick: () => Trip.setView("book"),
      }, ico("book"), h("span", null, "Not booked yet"), ico("chevron-right", "now-book__chev")));
  }

  /**
   * A compact second stop under the main one, with its own Navigate:
   *   kind "branch": split hour, phone set to "both": the other person's stop ("Gal, 13:45 / Lucerna passage")
   *   kind "then":   what follows soon after the current stop ("Then, 19:00 / Dinner at Linh")
   */
  function sideRow(kind, t, i) {
    const s = t.stop;
    const person = t.person;
    const when = Trip.stopTimeLabel(s);
    const meta = kind === "then" ? `Then, ${/^\d/.test(when) ? when : when.toLowerCase()}` : when;
    const key = `${kind}-${i}`;
    return h("div", { class: `now-side now-side--${kind}` },
      h("button", {
        type: "button", class: "now-side__name", "data-key": key,
        "aria-label": `${person ? whoName(person) + ", " : ""}${meta}: ${s.name}, show details`,
        onclick: () => Trip.openStop(s.id),
      },
        h("span", { class: "now-side__meta" }, person ? whoChip(person) : null, meta),
        h("span", { class: "now-side__stop" }, s.name)),
      h("div", { class: "now-side__acts" },
        kind === "branch" ? sideDistance(s) : null,
        h("a", {
          class: "btn btn--secondary now-side__nav", href: Trip.links.navigate(s),
          target: "_blank", rel: "noopener", "data-key": `${key}-nav`,
          "aria-label": `Navigate to ${s.name}`,
        }, ico("navigate"), "Navigate"),
        kind === "branch" ? h("button", {
          type: "button", class: "btn btn--secondary now-side__done", "data-key": `${key}-done`,
          "aria-label": `Done: ${s.name}`, onclick: () => markDone(s),
        }, ico("check"), h("span", { class: "sr-only" }, "Done")) : null),
      bookingLink(s, `${key}-book`));
  }

  /** "650 m away" under the other person's stop (only with a live position) */
  function sideDistance(s) {
    const o = origin();
    if (!o.mine) return null;
    const d = Trip.geo.distance(o, Trip.point(s));
    return h("span", { class: "now-side__dist" }, d < NEAR_M ? "You’re here" : `${Trip.fmt.distance(d)} away`);
  }

  /** phone set to "both", the split hour starts soon: one quiet note instead of two rows */
  function splitNote(list) {
    const t = Trip.stopTime(list[0].stop) || Trip.stopTimeLabel(list[0].stop);
    return h("div", { class: "now-side now-side--split" },
      h("p", { class: "now-side__meta" }, `Then, ${t}, you split up`),
      h("ul", { class: "now-side__people", role: "list" },
        list.map((x) => h("li", { class: "now-side__person" },
          x.person ? whoChip(x.person) : null,
          h("button", {
            type: "button", class: "now-side__link", "data-key": `split-${x.stop.id}`,
            "aria-label": `${x.person ? whoName(x.person) + ": " : ""}${x.stop.name}, show details`,
            onclick: () => Trip.openStop(x.stop.id),
          }, x.stop.name)))));
  }

  function thenRows(list) {
    if (list.length > 1) return splitNote(list);
    // On Adam's or Gal's own phone every solo stop is theirs: no chip needed.
    return list.map((t, i) => sideRow("then", me() === "both" ? t : { stop: t.stop, person: "" }, i));
  }

  /** "Who's using this phone? Both / Adam / Gal": only where it changes something (or once it's set) */
  function showWho(vm) {
    if (!Trip.store.setMe) return false;
    if (me() !== "both") return true;
    if (vm.kind === "before") return (Trip.days || []).some(dayHasWho);
    // set it up any time before the split hour, not only on that day
    if (vm.kind === "trip" || vm.kind === "done") return (Trip.days || []).some((d) => d.date >= vm.now.date && dayHasWho(d));
    return false;
  }

  function whoRow() {
    const m = me();
    return h("div", { class: "now-who", role: "radiogroup", "aria-labelledby": "now-who-label" },
      h("span", { class: "now-who__label", id: "now-who-label" }, "Who’s using this phone?"),
      h("div", { class: "now-who__seg" },
        ME_OPTIONS.map(([value, text]) =>
          h("label", { class: `now-who__opt now-who__opt--${value}` + (value === m ? " is-on" : "") },
            h("input", {
              type: "radio", name: "now-who", value, class: "now-who__input", "data-key": `who-${value}`,
              checked: value === m,
              onchange: () => { if (me() !== value) Trip.store.setMe(value); },
            }),
            h("span", { class: "now-who__txt" }, text)))));
  }

  /** the quiet footer: location status, then the who switch */
  function footer(vm) {
    return [locationRow(), showWho(vm) ? whoRow() : null];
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

  function stateLine(key, rest, stop) {
    const who = stop ? whoKey(stop) : "";
    return h("p", { class: "now-state" },
      h("span", { class: "now-state__key" }, key),
      rest ? h("span", { class: "now-state__rest" }, rest) : null,
      who ? whoChip(who) : null,
      stop && stop.optional ? h("span", { class: "tag now-tag" }, "Optional") : null);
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

  /** "Next 4 stops in Google Maps": a walking route through the coming stops, from where you are */
  function routeLink(vm) {
    if (!vm.day || !Trip.links.route) return null;
    const both = me() === "both";
    // split hour on a shared phone: each person's row has its own Navigate; one route would be someone else's
    if (both && (vm.also || []).length) return null;
    const list = ordered(vm.day).filter((s) =>
      forPerson(s, me()) && (!both || !s.who || s === vm.stop) && !Trip.store.isDone(s.id));
    const i = list.indexOf(vm.stop);
    const r = Trip.links.route(i >= 0 ? list.slice(i) : list);
    if (!r || r.stops.length < 2) return null;
    return h("a", {
      class: "now-route", href: r.url, target: "_blank", rel: "noopener", "data-key": "route",
      "aria-label": `Walking route through the next ${r.stops.length} stops in Google Maps`,
    }, ico("map"), h("span", null, `Walk the next ${r.stops.length} stops in Google Maps`), ico("external", "now-route__ext"));
  }

  function doneButton(stop) {
    return h("button", {
      type: "button", class: "btn btn--secondary now-btn", "data-key": "done",
      "aria-label": `Done: ${stop.name}`,
      onclick: () => markDone(stop),
    }, ico("check"), "Done");
  }

  /** flight stop: say when to leave; the flight time itself is set in the timeline (one control, 24 h) */
  function flightBlock(stop) {
    const flight = Trip.store.flightTime();
    const goSet = () => {
      const day = (Trip.days || []).find((d) => d.stops.includes(stop));
      if (day && Trip.selectDay) Trip.selectDay(day.date);
      requestAnimationFrame(() => {
        const el = document.getElementById("tl-flight-input");
        if (!el) return;
        el.scrollIntoView({ block: "center", behavior: reducedMotion() ? "auto" : "smooth" });
        el.focus({ preventScroll: true });
      });
    };
    if (flight) {
      return h("div", { class: "now-flight now-flight--set" },
        h("p", { class: "now-flight__text" },
          ico("plane"), `Leave by ${Trip.stopTime(stop)} (${Trip.leaveBefore(stop) / 60} h before your ${flight} flight)`),
        h("button", {
          type: "button", class: "btn btn--ghost now-flight__change", "data-key": "flight-change", onclick: goSet,
        }, "Change flight time"));
    }
    return h("div", { class: "now-flight" },
      h("p", { class: "now-flight__hint" }, ico("plane"),
        `Add your flight time and we’ll show when to leave (${Trip.leaveBefore(stop) / 60} h before).`),
      h("button", {
        type: "button", class: "btn btn--secondary now-flight__change", "data-key": "flight-set", onclick: goSet,
      }, "Set flight time"));
  }

  function locationRow() {
    const status = Trip.state.positionStatus;
    const has = !!Trip.state.position;
    const row = (icon, text, button) =>
      h("div", { class: "now-loc" }, icon ? ico(icon) : null,
        text ? h("span", { class: "now-loc__text" }, text) : null, button || null);

    if (status === "watching" && has) return null;   // "360 m away" already says it's live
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
      : stopCorner(stop);

    let key = vm.state === "now" ? "Now" : "Next";
    let rest = "";
    const t = Trip.stopTime(stop);
    if (stop.label && t) {
      rest = vm.state === "now" ? `from about ${t}` : `from about ${t} (in ${Trip.fmt.minutes(vm.until)})`;
      key += ",";
    } else if (vm.state === "now" && endMinutes(stop) != null) {
      key += ",";
      rest = `until ${stop.end}`;
    } else if (vm.state === "next" && !flightUnset) {
      key += ",";
      rest = `in ${Trip.fmt.minutes(vm.until)}`;
    }

    return [
      top(stop.district, corner),
      nameButton(stop),
      stateLine(key, rest, stop),
      bookingLink(stop),
      stop.flight ? flightBlock(stop) : null,
      distanceLine(stop),
      h("div", { class: "now-actions" }, navigateButton(stop), doneButton(stop)),
      routeLink(vm),
      (vm.also || []).map((t, i) => sideRow("branch", t, i)),
      thenRows(vm.then || []),
      footer(vm),
    ];
  }

  function buildBefore(vm) {
    const stop = vm.stop;
    const days = dayDiff(vm.now.date, vm.day.date);
    const t = Trip.stopTimeLabel(stop);
    const when = days === 1 ? "tomorrow" : days < 7 ? weekday(vm.day.date) : Trip.fmt.longDate(vm.day.date);
    const rest = /^\d/.test(t) ? `${when} at ${t}` : `${when}, ${t.toLowerCase()}`;
    return [
      top(stop.district, stopCorner(stop, vm.day.tab)),
      nameButton(stop),
      stateLine("First stop,", rest, stop),
      days > 1 ? h("p", { class: "now-note" }, `The trip starts in ${days} days.`) : null,
      bookingLink(stop),
      stop.flight ? flightBlock(stop) : null,
      distanceLine(stop),
      h("div", { class: "now-actions now-actions--single" }, navigateButton(stop)),
      (vm.also || []).map((t, i) => sideRow("branch", t, i)),
      footer(vm),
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
    if (showWho(vm)) parts.push(whoRow());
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
      for (const t of vm.also || []) msg += `. ${t.person ? whoName(t.person) + ": " : ""}${t.stop.name}`;
    } else if (vm.kind === "before" && vm.stop) msg = `First stop: ${vm.stop.name}`;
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
    const target = vm.stop && vm.state
      ? { stop: vm.stop, state: vm.state, also: (vm.also || []).map((t) => t.stop) }
      : null;
    current = target;
    const key = target
      ? `${target.stop.id}|${target.state}|${target.also.map((s) => s.id).join(",")}`
      : `|${vm.kind}`;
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
      emitTarget();
    }
  }

  /** target:change {id, state, also: [ids of the other person's stop during a split hour]} */
  function emitTarget() {
    Trip.emit("target:change", {
      id: current ? current.stop.id : null,
      state: current ? current.state : null,
      also: current ? current.also.map((s) => s.id) : [],
    });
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
      Trip.on("flight:change", () => render(true));
      Trip.on("me:change", () => { animateNext = true; render(true); });
      Trip.on("booking:change", () => render());
      Trip.on("position", () => render());
      Trip.on("position:status", () => render());
      Trip.on("day:select", () => {
        render();
        // Timeline re-renders on day:select after us: hand it the current target again.
        setTimeout(emitTarget, 0);
      });
      Trip.on("position:request", () => Geo.request(false));
      // Another tab changed done / booked / me / flight: catch up.
      window.addEventListener("storage", (e) => {
        if (!e.key || e.key.startsWith("prague26:")) render();
      });

      render(true);
      setInterval(() => render(), TICK_MS);
      document.addEventListener("visibilitychange", () => { if (!document.hidden) render(); });

      try {
        Geo.init();
      } catch (err) {
        console.error("[Now] geolocation init failed", err);
      }
    },

    /** {stop, state: "now" | "next", also: [the other person's stop during a split hour]} or null */
    target() {
      return current ? { stop: current.stop, state: current.state, also: current.also.slice() } : null;
    },
  };
})();
