/*
  core.js: shared helpers, state, storage and the event bus.
  Every module talks to the others only through this file (Trip.on / Trip.emit and the helpers below).
*/
(function () {
  "use strict";

  const DATA = window.TRIP;
  const TZ = DATA.timezone || "Europe/Prague";
  const bus = new EventTarget();
  const params = new URLSearchParams(location.search);

  const Trip = (window.Trip = {
    data: DATA,
    days: DATA.days,
    home: DATA.home,
    params,
    state: {
      date: null,            // selected day "YYYY-MM-DD"
      view: "plan",          // "plan" | "book" | "buy" | "budget" | "tips"
      position: null,        // {lat, lng, accuracy, ts} or null
      positionStatus: "idle" // "idle" | "prompt" | "watching" | "denied" | "unavailable" | "error"
    },

    /* ── events ─────────────────────────────────────────────── */
    on(name, fn) {
      const handler = (e) => fn(e.detail || {});
      bus.addEventListener(name, handler);
      return () => bus.removeEventListener(name, handler);
    },
    emit(name, detail) {
      bus.dispatchEvent(new CustomEvent(name, { detail: detail || {} }));
    },
  });

  /* ── storage (localStorage, never throws) ──────────────────── */
  const NS = "prague26:";
  function read(key, fallback) {
    try {
      const v = localStorage.getItem(NS + key);
      return v == null ? fallback : JSON.parse(v);
    } catch (_) {
      return fallback;
    }
  }
  function write(key, value) {
    try {
      if (value == null) localStorage.removeItem(NS + key);
      else localStorage.setItem(NS + key, JSON.stringify(value));
    } catch (_) { /* private mode / quota: ignore */ }
  }

  Trip.store = {
    get: read,
    set: write,

    isDone(id) { return !!read("done", {})[id]; },
    setDone(id, done) {
      const d = read("done", {});
      if (done) d[id] = Date.now(); else delete d[id];
      write("done", d);
      Trip.emit("done:change", { id, done: !!done });
    },

    isChecked(id) { return !!read("checklist", {})[id]; },
    setChecked(id, checked) {
      const c = read("checklist", {});
      if (checked) c[id] = Date.now(); else delete c[id];
      write("checklist", c);
      Trip.emit("checklist:change", { id, checked: !!checked });
    },
    customItems() { return read("checklist-custom", []); },          // [{id, text}]
    setCustomItems(items) { write("checklist-custom", items); Trip.emit("checklist:change", {}); },

    /* Book tab: reservation ticked off as booked */
    isBooked(id) { return !!read("booked", {})[id]; },
    setBooked(id, booked) {
      const c = read("booked", {});
      if (booked) c[id] = Date.now(); else delete c[id];
      write("booked", c);
      Trip.emit("booking:change", { id, booked: !!booked });
    },

    /* Buy tab: item ticked off as bought / paid */
    isBought(id) { return !!read("bought", {})[id]; },
    setBought(id, bought) {
      const c = read("bought", {});
      if (bought) c[id] = Date.now(); else delete c[id];
      write("bought", c);
      Trip.emit("buy:change", { id, bought: !!bought });
    },

    /* whose phone this is: "both" | "adam" | "gal" (filters stops that have `who`) */
    me() { return read("me", "both"); },
    setMe(v) { write("me", v); Trip.emit("me:change", { me: v }); },

    flightTime() { return read("flight", null); },                   // "HH:MM" or null
    setFlightTime(hm) {
      write("flight", hm || null);
      Trip.emit("flight:change", { time: hm || null });
    },

    theme() { return read("theme", "auto"); },                       // "auto" | "light" | "dark"
    setTheme(t) { write("theme", t); Trip.emit("theme:change", { theme: t }); },
  };

  /* ── time (always Europe/Prague) ───────────────────────────── */
  const partsFmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  });
  const pad = (n) => String(n).padStart(2, "0");

  // QA override: ?now=2026-12-18T10:05 pretends it's that Prague time (and keeps ticking).
  const fakeNow = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/.exec(params.get("now") || "");
  const loadedAt = Date.now();

  Trip.time = {
    /** {date:"YYYY-MM-DD", minutes: minutes since midnight, hm:"HH:MM"} in Prague */
    now() {
      if (fakeNow) {
        const elapsed = Math.floor((Date.now() - loadedAt) / 60000);
        const minutes = +fakeNow[2] * 60 + +fakeNow[3] + elapsed;
        return { date: fakeNow[1], minutes, hm: Trip.time.fromMinutes(minutes) };
      }
      const p = {};
      for (const x of partsFmt.formatToParts(new Date())) p[x.type] = x.value;
      const hh = +p.hour % 24;
      return { date: `${p.year}-${p.month}-${p.day}`, minutes: hh * 60 + +p.minute, hm: `${pad(hh)}:${p.minute}` };
    },
    toMinutes(hm) {
      const m = /^(\d{1,2}):(\d{2})$/.exec(hm || "");
      return m ? +m[1] * 60 + +m[2] : null;
    },
    fromMinutes(min) {
      const m = ((Math.round(min) % 1440) + 1440) % 1440;
      return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
    },
    /** today's date if it's a trip day, else the first day (before the trip) or last day (after). */
    initialDate() {
      const today = Trip.time.now().date;
      const dates = DATA.days.map((d) => d.date);
      if (dates.includes(today)) return today;
      return today < dates[0] ? dates[0] : dates[dates.length - 1];
    },
  };

  /* ── stops ─────────────────────────────────────────────────── */
  const index = new Map(); // id -> {stop, day, number}
  DATA.days.forEach((day) =>
    day.stops.forEach((stop, i) => index.set(stop.id, { stop, day, number: i + 1 }))
  );

  Trip.getDay = (date) => DATA.days.find((d) => d.date === date) || null;
  Trip.getStop = (id) => index.get(id) || null;           // {stop, day, number}
  Trip.stopNumber = (stop) => index.get(stop.id).number;  // 1-based, per day, includes home stops
  Trip.dayOf = (stop) => index.get(stop.id).day;
  Trip.point = (stop) => (stop.home ? { lat: DATA.home.lat, lng: DATA.home.lng } : { lat: stop.lat, lng: stop.lng });

  /** minutes since midnight for the stop, or null (flight stop with no flight time set) */
  /** minutes before departure to leave for the airport (data: stop.leaveBefore) */
  Trip.leaveBefore = (stop) => (stop && stop.leaveBefore) || 180;

  Trip.stopMinutes = (stop) => {
    if (stop.flight) {
      const f = Trip.time.toMinutes(Trip.store.flightTime());
      return f == null ? null : f - Trip.leaveBefore(stop); // stop.leaveBefore minutes, default 3 h
    }
    return Trip.time.toMinutes(stop.time);
  };
  /** "09:30", or null if unknown */
  Trip.stopTime = (stop) => {
    const m = Trip.stopMinutes(stop);
    return m == null ? null : Trip.time.fromMinutes(m);
  };
  /** what to print as the stop's time: "09:30", "Evening", or "3 h before flight" */
  Trip.stopTimeLabel = (stop) => {
    if (stop.label) return stop.label;
    const t = Trip.stopTime(stop);
    if (t == null) return `${Trip.leaveBefore(stop) / 60} h before flight`;
    return stop.end ? `${t}–${stop.end}` : t;
  };
  /** end of a stop in minutes (stop.end), or null */
  Trip.stopEndMinutes = (stop) => Trip.time.toMinutes(stop.end);

  /* ── who: stops for only one of you ("Adam" / "Gal") ────────── */
  /** true if this stop is for whoever uses this phone (Trip.store.me()) */
  Trip.forMe = (stop) => {
    const me = Trip.store.me();
    return !stop.who || me === "both" || String(stop.who).toLowerCase() === me;
  };

  /* ── money: Buy items -> Budget (all CZK) ───────────────────── */
  Trip.budget = {
    /** total for the two of you for one buy item, or null if the price is unknown */
    itemTotal(b) {
      if (typeof b.total === "number") return b.total;
      if (typeof b.czk !== "number") return null;
      return b.per === "group" ? b.czk : b.czk * (b.people == null ? 2 : b.people);
    },
    /** {date, total, estimate, unknown, items:[{item, total}]} for a date (null date = whole trip items) */
    day(date) {
      const items = (DATA.buy || []).filter((b) => (b.date || null) === (date || null));
      let total = 0, estimate = false, unknown = 0;
      const rows = items.map((b) => {
        const t = Trip.budget.itemTotal(b);
        if (t == null) unknown++; else { total += t; if (b.estimate) estimate = true; }
        return { item: b, total: t };
      });
      return { date: date || null, total, estimate, unknown, items: rows };
    },
  };
  /** sort key used for "what's next": falls back to the stop's nominal time */
  Trip.stopSortMinutes = (stop) => {
    const m = Trip.stopMinutes(stop);
    return m == null ? Trip.time.toMinutes(stop.time) : m;
  };

  /* ── links ─────────────────────────────────────────────────── */
  const GM = "https://www.google.com/maps";
  const TRAVEL = { walk: "walking", tram: "transit", taxi: "driving" };
  const ll = (p) => `${p.lat},${p.lng}`;
  /** the Google Maps text for a stop: its name + address query (resolves the real venue) */
  const placeText = (stop) => (stop.home ? DATA.home.maps : stop.maps) || null;

  /** more than 1.5 km from the phone's live position (unknown position: false) */
  const FAR_M = 1500;
  const farFromHere = (stop) => {
    const p = Trip.state && Trip.state.position;
    return !!(p && Number.isFinite(p.lat) && Number.isFinite(p.lng) && Trip.geo.distance(p, Trip.point(stop)) > FAR_M);
  };

  Trip.links = {
    /** Google Maps directions from the current location.
        walk -> walking, tram -> transit, taxi -> driving. Destination = the venue query (shows its name),
        falling back to the coordinates. */
    navigate(stop) {
      let mode = TRAVEL[stop.mode] || "walking";
      // a "walk" stop assumes you come from the stop before; if you're far away (skipped a stop), don't send a 4 km walk
      if (mode === "walking" && farFromHere(stop)) mode = "transit";
      const dest = placeText(stop) || ll(Trip.point(stop));
      return `${GM}/dir/?api=1&destination=${encodeURIComponent(dest)}&travelmode=${mode}`;
    },
    /** Google Maps place search (shows the place card with hours) */
    maps(stop) {
      const q = placeText(stop) || `${stop.name}, Prague`;
      return `${GM}/search/?api=1&query=${encodeURIComponent(q)}`;
    },
    mapsQuery(q) {
      return `${GM}/search/?api=1&query=${encodeURIComponent(q)}`;
    },
    /** Google Images search */
    images(stop) {
      const q = stop.home ? "Masná street Prague Old Town" : `${stop.name} Prague`;
      return `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(q)}`;
    },
    /**
      Google Maps directions for a list of stops, split so every link works on a phone:
      - Google ignores waypoints in transit mode, so a tram or taxi leg is its own single-destination link
        (taxi -> driving, tram -> transit);
      - walking stops are grouped, at most 3 waypoints + destination per link (the mobile limit);
      - consecutive stops at the same place (< 60 m, e.g. ping pong then wellness) count once.
      opts.from: a stop or {lat,lng} where the first link starts; omit to start from the phone's location.
      Returns [{url, mode: "walking"|"transit"|"driving", stops: [...]}].
    */
    routeBlocks(stops, opts) {
      const o = opts || {};
      // stops at the same place (< 60 m, e.g. ping pong then wellness) share one point; the block still lists both
      const groups = [];
      for (const s of stops || []) {
        const g = groups[groups.length - 1];
        if (g && Trip.geo.distance(Trip.point(g.at), Trip.point(s)) < 60) {
          g.stops.push(s);
          if (g.at.optional && !s.optional) g.at = s;   // aim for the stop you'll surely go to
          continue;
        }
        groups.push({ at: s, mode: s.mode || "walk", stops: [s] });
      }
      // starting from the phone's location but far from the first stop: ride there, don't walk
      if (!o.from && groups[0] && groups[0].mode === "walk" && farFromHere(groups[0].at)) groups[0].mode = "tram";
      const dir = (origin, chunk, mode) => {
        const dest = chunk[chunk.length - 1].at;
        const destText = placeText(dest) || ll(Trip.point(dest));
        let url = `${GM}/dir/?api=1`;
        if (origin) url += `&origin=${encodeURIComponent(ll(origin.lat != null ? origin : Trip.point(origin)))}`;
        url += `&destination=${encodeURIComponent(destText)}`;
        const way = chunk.slice(0, -1).map((g) => ll(Trip.point(g.at))).join("|");
        if (way) url += `&waypoints=${encodeURIComponent(way)}`;
        return `${url}&travelmode=${mode}`;
      };
      const flat = (chunk) => chunk.flatMap((g) => g.stops);
      const blocks = [];
      let origin = o.from || null;
      let i = 0;
      while (i < groups.length) {
        const g = groups[i];
        if (g.mode !== "walk") {
          const mode = TRAVEL[g.mode] || "transit";
          blocks.push({ url: dir(origin, [g], mode), mode, stops: flat([g]) });
          origin = g.at; i++;
          continue;
        }
        const chunk = [g]; i++;
        while (i < groups.length && chunk.length < 4 && groups[i].mode === "walk") chunk.push(groups[i++]);
        blocks.push({ url: dir(origin, chunk, "walking"), mode: "walking", stops: flat(chunk) });
        origin = chunk[chunk.length - 1].at;
      }
      return blocks;
    },
    /** the first routeBlocks link from the phone's location: "next stops in Google Maps" */
    route(stops) {
      return Trip.links.routeBlocks(stops)[0] || null;
    },
  };

  /* Installed iOS home-screen app: a target="_blank" Google Maps link opens a sandboxed in-app browser
     (consent wall, no location) instead of the Google Maps app. Open such links in the top window
     so iOS hands them to the app. Android and normal browsers keep the new tab. */
  Trip.isStandalone = () =>
    navigator.standalone === true || (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches);
  document.addEventListener("click", (e) => {
    const a = e.target && e.target.closest && e.target.closest("a[href]");
    if (!a || navigator.standalone !== true) return;
    if (/^https:\/\/(www\.)?google\.[a-z.]+\/(maps|search)/.test(a.href) && a.target === "_blank") {
      a.target = "_top";
    }
  }, true);

  /* ── geo + formatting ──────────────────────────────────────── */
  Trip.geo = {
    /** metres between {lat,lng} points */
    distance(a, b) {
      const R = 6371000, rad = Math.PI / 180;
      const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
      const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
      return 2 * R * Math.asin(Math.sqrt(h));
    },
    /** rough walking minutes for a straight-line distance (1.3 detour factor, 4.5 km/h) */
    walkMinutes(metres) {
      return Math.max(1, Math.round((metres * 1.3) / 75));
    },
  };

  Trip.fmt = {
    distance(m) {
      if (m < 1000) return `${Math.max(10, Math.round(m / 10) * 10)} m`;
      return `${(m / 1000).toFixed(m < 10000 ? 1 : 0)} km`;
    },
    minutes(min) {
      min = Math.round(min);
      if (min < 60) return `${min} min`;
      const h = Math.floor(min / 60), r = min % 60;
      return r ? `${h} h ${r} min` : `${h} h`;
    },
    /** "Friday 18 December" for "2026-12-18" */
    longDate(date) {
      const [y, m, d] = date.split("-").map(Number);
      return new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })
        .format(new Date(Date.UTC(y, m - 1, d)));
    },
  };

  /* ── safe DOM helpers ──────────────────────────────────────── */
  const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  Trip.esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ESC[c]);

  /**
   * Trip.h("button", {class: "btn", onclick: fn, "aria-label": "Close"}, "text", childNode, [more])
   * Strings become text nodes (safe). Use {html: "..."} ONLY for trusted strings such as Trip.icon(...).
   */
  Trip.h = function h(tag, attrs, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "dataset") Object.assign(el.dataset, v);
      else if (k === "html") el.innerHTML = v;
      else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const c of children.flat(Infinity)) {
      if (c == null || c === false) continue;
      el.append(c.nodeType ? c : document.createTextNode(String(c)));
    }
    return el;
  };

  /** returns the URL if it is https and (optionally) on one of the allowed host suffixes, else null */
  Trip.safeUrl = (u, hosts) => {
    try {
      const x = new URL(u);
      if (x.protocol !== "https:") return null;
      if (hosts && !hosts.some((d) => x.hostname === d || x.hostname.endsWith("." + d))) return null;
      return x.href;
    } catch (_) {
      return null;
    }
  };

  /** plain text from an HTML fragment returned by an API (never inserted as HTML) */
  Trip.stripHtml = (html) => {
    const doc = new DOMParser().parseFromString(String(html || ""), "text/html");
    return (doc.body.textContent || "").replace(/\s+/g, " ").trim();
  };

  /** icon SVG markup (trusted, from js/icons.js); "" if missing */
  Trip.icon = (name) => (Trip.icons && Trip.icons[name]) || "";

  /** small toast at the bottom: Trip.toast("Marked done", {action: "Undo", onAction: fn}) */
  Trip.toast = (message, opts = {}) => {
    const root = document.getElementById("toast-root");
    if (!root) return;
    root.textContent = "";
    const el = Trip.h("div", { class: "toast", role: "status" }, Trip.h("span", { class: "toast__msg" }, message));
    if (opts.action) {
      el.append(
        Trip.h("button", {
          class: "toast__action", type: "button",
          onclick: () => { el.remove(); opts.onAction && opts.onAction(); },
        }, opts.action)
      );
    }
    root.append(el);
    setTimeout(() => el.remove(), opts.timeout || 5000);
  };

  /* ── app-level actions (emit events) ───────────────────────── */
  Trip.selectDay = (date) => {
    if (!Trip.getDay(date)) return;
    Trip.state.date = date;
    Trip.emit("day:select", { date });
  };
  Trip.openStop = (id) => {
    const found = Trip.getStop(id);
    if (!found) return;
    if (Trip.state.date !== found.day.date) Trip.selectDay(found.day.date);
    Trip.emit("stop:open", { id });
  };
  Trip.closeStop = () => Trip.emit("stop:close", {});
  Trip.setView = (view) => {
    Trip.state.view = view;
    Trip.emit("view:change", { view });
  };
  Trip.setPosition = (pos) => {
    Trip.state.position = pos;
    Trip.emit("position", pos || {});
  };
  Trip.setPositionStatus = (status) => {
    Trip.state.positionStatus = status;
    Trip.emit("position:status", { status });
  };
})();
