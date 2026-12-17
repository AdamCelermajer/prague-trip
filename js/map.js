/*
  map.js: the day map (Leaflet 1.9, global L). Owner: A2 (map).
  Trip.Map = { init }. Does nothing at load time; init() subscribes to Trip events and renders into #map.

  - day:select  -> numbered stop tags, the home tag, the day's route, fit to bounds
  - labels      -> greedy collision-free placement in pixel space (re-run on zoom / resize / font load)
  - routes      -> straight lines first, then FOSSGIS walking geometry (cached 30 days in Trip.store)
  - stop:open / stop:close / target:change / done:change -> marker states
  - position / position:status -> blue dot, accuracy circle, "Show my location" button
*/
(function () {
  "use strict";
  const Trip = window.Trip;
  if (!Trip) return;

  /* ── settings ──────────────────────────────────────────────── */
  /* Tiles: OpenStreetMap standard. No subdomains, no retina {r} (OSM has no @2x), and never prefetch or
     bulk-download (OSM tile policy). CARTO Voyager was the first choice, but it now needs an API key from
     carto.com/basemaps/apikey (keyless requests get an "API KEY REQUIRED" placeholder tile):
       url: "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", subdomains: "abcd",
       attribution: OSM + ' &copy; <a href="https://carto.com/attributions">CARTO</a>'                        */
  const TILES = {
    url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors',
  };
  const ROUTER = "https://routing.openstreetmap.de/routed-foot/route/v1/driving/";
  const ROUTE_TTL = 30 * 24 * 3600 * 1000;   // 30 days
  const ROUTE_TIMEOUT = 8000;
  const ROUTE_CONCURRENCY = 2;
  const ROUTE_GAP = 400;                     // ms between request starts
  const ROUTE_RETRY_AFTER = 5 * 60 * 1000;   // a leg that failed isn't retried for 5 min
  const ROUTE_PAUSE = 2 * 60 * 1000;         // after a 429 / refused connection, no requests for 2 min
  const SHEET_COVER = 0.6;                   // the stop sheet covers the lower ~60% of the screen
  const FIT_PAD_TL = [34, 34];               // [left, top] px
  const FIT_PAD_BR = [62, 34];               // [right, bottom] px (right: the control column)
  const FIT_MAX_ZOOM = 17;
  const LABEL_GAP = 3;                       // px between plate and label
  const PLATE_GAP = 2;                       // px plates must keep from each other to stay on their point
  const DEBUG = Trip.params.has("mapdebug");
  const reducedMotion = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);

  /* icon fallbacks, only used until/unless js/icons.js provides them */
  const SVG = (d) =>
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" ' +
    'stroke-linejoin="round" class="icon" aria-hidden="true">' + d + "</svg>";
  const FALLBACK_ICONS = {
    home: SVG('<path d="M3 11 12 4l9 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5h4v5"/>'),
    location: SVG('<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>'),
    "location-off": SVG('<circle cx="12" cy="12" r="7"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4 4l16 16"/>'),
    external: SVG('<path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
  };
  const icon = (name) => Trip.icon(name) || FALLBACK_ICONS[name] || "";
  const h = Trip.h;

  /* ── state ─────────────────────────────────────────────────── */
  const S = {
    el: null,          // #map
    map: null,
    tagLayer: null,
    routeLayer: null,
    legend: null,
    locateBtn: null,
    note: null,        // offline tiles note
    me: null,          // position marker
    meAcc: null,       // accuracy circle
    entries: [],       // markers of the current day
    legs: [],
    date: null,
    gen: 0,            // bumps on every day redraw (stale router answers are ignored)
    openId: null,
    targetId: null,
    locatePending: false,
    needsFit: false,
    layoutQueued: false,
    noLeaflet: false,
    tiles: { ok: 0, err: 0 },
  };

  const safe = (fn) => function () {
    try { return fn.apply(this, arguments); } catch (err) { console.warn("[Map]", err); }
  };
  const finite = (p) => p && Number.isFinite(p.lat) && Number.isFinite(p.lng);

  /* ══════════════════════════════════════════════════════════════
     init
     ══════════════════════════════════════════════════════════════ */
  function init() {
    S.el = document.getElementById("map");
    if (!S.el) return;

    Trip.on("day:select", safe((d) => showDay(d.date)));
    Trip.on("view:change", safe((d) => { if (d.view === "plan") requestAnimationFrame(safe(refreshSize)); }));
    Trip.on("stop:open", safe((d) => openStop(d.id)));
    Trip.on("stop:close", safe(() => { S.openId = null; applyStates(); }));
    Trip.on("target:change", safe((d) => { S.targetId = d.id || null; S.targetState = d.state || null; applyStates(); }));
    Trip.on("done:change", safe(() => applyStates()));
    Trip.on("position", safe(onPosition));
    Trip.on("position:status", safe((d) => updateLocateButton(d.status)));

    if (!window.L || !L.map) {
      S.noLeaflet = true;
      renderFallback(Trip.state.date);
      return;
    }
    try {
      createMap();
    } catch (err) {
      console.warn("[Map] could not start Leaflet", err);
      S.noLeaflet = true;
      renderFallback(Trip.state.date);
      return;
    }
    if (Trip.state.date) showDay(Trip.state.date);
    if (Trip.state.position) onPosition(Trip.state.position);
    updateLocateButton(Trip.state.positionStatus);
  }

  /* ── Leaflet missing: say so, and offer Google Maps ─────────── */
  function renderFallback(date) {
    const el = S.el;
    if (!el) return;
    const day = (date && Trip.getDay(date)) || Trip.days[0];
    const first = day && day.stops[0];
    el.textContent = "";
    el.classList.add("map-fallback");
    el.append(
      h("div", { class: "map-fallback__box" },
        h("p", { class: "map-fallback__title" }, "The map didn't load."),
        h("p", { class: "map-fallback__text" }, "You may be offline. Reload the page when you have a connection."),
        first && h("a", {
          class: "btn btn--secondary map-fallback__link",
          href: Trip.links.maps(first), target: "_blank", rel: "noopener",
        }, h("span", { html: icon("map") || icon("external") }), first.home ? "Open the apartment in Google Maps" : "Open the first stop in Google Maps")
      )
    );
  }

  /* ── map, tiles, controls ──────────────────────────────────── */
  function createMap() {
    const map = (S.map = L.map(S.el, {
      zoomControl: false,
      zoomSnap: 0.25,
      zoomDelta: 1,
      minZoom: 10,
      maxZoom: 19,
      scrollWheelZoom: false,       // enabled after a click on the map (desktop); keeps page scroll usable
      tap: false,
      bounceAtZoomLimits: false,
      zoomAnimation: !reducedMotion,
      fadeAnimation: !reducedMotion,
      markerZoomAnimation: !reducedMotion,
      inertia: !reducedMotion,
    }));
    map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');
    map.setView([Trip.home.lat, Trip.home.lng], 15);

    const tiles = L.tileLayer(TILES.url, {
      maxZoom: TILES.maxZoom,
      attribution: TILES.attribution,
      crossOrigin: true,
      keepBuffer: 2,
    }).addTo(map);
    tiles.on("tileload", () => { S.tiles.ok++; showTileNote(false); });
    tiles.on("tileerror", () => { S.tiles.err++; if (S.tiles.err >= 4 && S.tiles.ok === 0) showTileNote(true); });

    const mePane = map.createPane("map-me");
    mePane.style.zIndex = 650;          // above stop tags, but never takes taps
    mePane.style.pointerEvents = "none";

    S.routeLayer = L.layerGroup().addTo(map);
    S.tagLayer = L.layerGroup().addTo(map);

    L.control.zoom({ position: "topright", zoomInTitle: "Zoom in", zoomOutTitle: "Zoom out" }).addTo(map);
    addLocateControl();
    addLegendControl();
    addNoteControl();

    // Desktop: wheel zoom only once the map has been clicked, so the page keeps scrolling.
    map.on("click", () => map.scrollWheelZoom.enable());
    S.el.addEventListener("mouseleave", () => map.scrollWheelZoom.disable());

    map.on("zoomend resize", scheduleLayout);
    if (document.fonts) {
      document.fonts.ready.then(scheduleLayout, () => {});
      document.fonts.addEventListener && document.fonts.addEventListener("loadingdone", scheduleLayout);
    }
    if (window.ResizeObserver) {
      let last = "";
      new ResizeObserver(safe(() => {
        const key = S.el.clientWidth + "x" + S.el.clientHeight;
        if (key !== last) { last = key; refreshSize(); }
      })).observe(S.el);
    }
    requestAnimationFrame(safe(refreshSize));
  }

  function refreshSize() {
    if (!S.map) return;
    S.map.invalidateSize({ pan: false });
    const size = S.map.getSize();
    if (!size.x || !size.y) return;
    if (S.needsFit) fitDay();
    scheduleLayout();
  }

  function addLocateControl() {
    const Locate = L.Control.extend({
      options: { position: "topright" },
      onAdd() {
        const wrap = L.DomUtil.create("div", "leaflet-bar map-locate");
        const btn = h("button", {
          type: "button", class: "map-locate__btn", "aria-label": "Show my location", title: "Show my location",
          html: icon("location"),
        });
        btn.addEventListener("click", safe(onLocateClick));
        wrap.append(btn);
        L.DomEvent.disableClickPropagation(wrap);
        L.DomEvent.disableScrollPropagation(wrap);
        S.locateBtn = btn;
        return wrap;
      },
    });
    new Locate().addTo(S.map);
  }

  function addLegendControl() {
    const Legend = L.Control.extend({
      options: { position: "bottomleft" },
      onAdd() {
        const swatch = (cls) =>
          '<svg class="map-legend__swatch" viewBox="0 0 30 10" width="30" height="10" aria-hidden="true">' +
          '<line class="' + cls + '" x1="3" y1="5" x2="27" y2="5"/></svg>';
        const el = h("div", { class: "map-legend", hidden: true },
          h("span", { class: "map-legend__row", html: swatch("map-legend__walk") }, "Walk"),
          h("span", { class: "map-legend__row", html: swatch("map-legend__ride") }, "Tram or taxi"));
        L.DomEvent.disableClickPropagation(el);
        S.legend = el;
        return el;
      },
    });
    new Legend().addTo(S.map);
  }

  function addNoteControl() {
    const Note = L.Control.extend({
      options: { position: "topleft" },
      onAdd() {
        const el = h("div", { class: "map-note", role: "status", hidden: true },
          "Map tiles didn't load. You may be offline.");
        S.note = el;
        return el;
      },
    });
    new Note().addTo(S.map);
  }

  function showTileNote(show) {
    if (!S.note || S.note.hidden === !show) return;
    S.note.hidden = !show;
    scheduleLayout();
  }

  /* ══════════════════════════════════════════════════════════════
     the day: markers, route, fit
     ══════════════════════════════════════════════════════════════ */
  function showDay(date) {
    if (S.noLeaflet) { renderFallback(date); return; }
    if (!S.map) return;
    const day = Trip.getDay(date);
    if (!day) return;

    S.date = date;
    S.gen++;
    routeQueue.length = 0;
    S.tagLayer.clearLayers();
    S.routeLayer.clearLayers();
    S.entries = buildEntries(day);
    S.entries.forEach(addMarker);
    if (S.openId && !entryFor(S.openId)) S.openId = null;
    applyStates();
    drawRoute(day);
    fitDay();
  }

  function buildEntries(day) {
    const list = [];
    const homeStops = day.stops.filter((s) => s.home);
    const nums = homeStops.map((s) => Trip.stopNumber(s));
    list.push({
      key: "home", home: true, ids: homeStops.map((s) => s.id), stops: homeStops,
      latlng: L.latLng(Trip.home.lat, Trip.home.lng),
      num: null, order: 0,
      name: "Home" + (nums.length ? " " + nums.join(", ") : ""),
      aria: "Home, " + Trip.home.name + (nums.length ? ", stop " + nums.join(" and ") : ""),
    });
    day.stops.forEach((s) => {
      if (s.home) return;
      const p = Trip.point(s);
      if (!finite(p)) return;
      const n = Trip.stopNumber(s);
      list.push({
        key: s.id, home: false, ids: [s.id], stops: [s],
        latlng: L.latLng(p.lat, p.lng), num: n, order: n,
        name: String(s.name || ""), optional: !!s.optional,
        aria: "Stop " + n + ", " + s.name + (s.optional ? ", optional" : ""),
      });
    });
    return list;
  }

  function addMarker(e) {
    const plate = h("span", {
      class: "plate-num map-tag__plate" + (e.home ? " plate-num--home" : ""),
      html: e.home ? icon("home") : null,
    }, e.home ? null : String(e.num));
    const label = h("span", { class: "map-tag__label", title: e.name }, h("span", { class: "map-tag__text" }, e.name));
    const dot = h("span", { class: "map-tag__dot" });
    const leader = h("span", { class: "map-tag__leader" });
    const root = h("div", {
      class: "map-tag" + (e.home ? " map-tag--home" : "") + (e.optional ? " map-tag--optional" : ""),
    }, leader, dot, label, plate);

    const marker = L.marker(e.latlng, {
      icon: L.divIcon({ className: "map-tag-icon", html: root, iconSize: null }),
      keyboard: true,
      riseOnHover: false,
    });
    marker.on("click", safe(() => tapEntry(e)));
    marker.addTo(S.tagLayer);

    const iconEl = marker.getElement();
    if (iconEl) {
      iconEl.setAttribute("aria-label", e.aria);
      iconEl.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); safe(tapEntry)(e); }
      });
    }
    Object.assign(e, { marker, root, plate, label, dot, leader });
  }

  function tapEntry(e) {
    if (!e.home) { Trip.openStop(e.key); return; }
    if (e.stops.length) {
      const next = e.stops.find((s) => !Trip.store.isDone(s.id)) || e.stops[0];
      Trip.openStop(next.id);
    } else {
      Trip.toast(Trip.home.name + ", " + Trip.home.address);
    }
  }

  const entryFor = (id) => S.entries.find((e) => e.ids.includes(id)) || null;

  /** classes + stacking for done / open / target */
  function applyStates() {
    for (const e of S.entries) {
      if (!e.root) continue;
      const done = e.ids.length > 0 && e.ids.every((id) => Trip.store.isDone(id));
      const open = !!S.openId && e.ids.includes(S.openId);
      const target = !!S.targetId && e.ids.includes(S.targetId);
      e.root.classList.toggle("is-done", done);
      e.root.classList.toggle("is-open", open);
      e.root.classList.toggle("is-target", target);
      setZ(e);
      const el = e.marker.getElement();
      if (el) el.setAttribute("aria-label", e.aria + (done ? ", done" : "") + (target ? ", " + (S.targetState || "next") : ""));
    }
  }

  /** open > target > normal > callouts (a callout's dot must never sit on top of another plate) */
  function setZ(e) {
    const c = e.root.classList;
    e.marker.setZIndexOffset(c.contains("is-open") ? 2000 : c.contains("is-target") ? 1000 : c.contains("is-displaced") ? -1000 : 0);
  }

  function fitDay() {
    const map = S.map;
    if (!map || !S.entries.length) return;
    const size = map.getSize();
    if (!size.x || !size.y) { S.needsFit = true; return; }
    S.needsFit = false;
    const bounds = L.latLngBounds(S.entries.map((e) => e.latlng));
    // the legend sits bottom-left: keep plates clear of it
    const legendH = S.legend && !S.legend.hidden ? S.legend.offsetHeight + 8 : 0;
    map.fitBounds(bounds, {
      paddingTopLeft: FIT_PAD_TL,
      paddingBottomRight: [FIT_PAD_BR[0], FIT_PAD_BR[1] + legendH],
      maxZoom: FIT_MAX_ZOOM, animate: false,
    });
    scheduleLayout();
  }

  /* ══════════════════════════════════════════════════════════════
     route: straight lines now, router geometry when it arrives
     ══════════════════════════════════════════════════════════════ */
  function drawRoute(day) {
    const legs = [];
    let prev = { lat: Trip.home.lat, lng: Trip.home.lng };
    for (const s of day.stops) {
      const p = Trip.point(s);
      if (!finite(p)) continue;
      if (Trip.geo.distance(prev, p) >= 5) {
        legs.push({ from: prev, to: p, walk: !s.mode || s.mode === "walk" });
      }
      prev = p;
    }
    S.legs = legs;

    // quieter tram/taxi lines first, so walking dots sit on top
    const gen = S.gen;
    legs.filter((l) => !l.walk).forEach((l) => {
      L.polyline([l.from, l.to], {
        className: "map-route map-route--ride", weight: 3, dashArray: "9 8", lineCap: "butt", interactive: false,
      }).addTo(S.routeLayer);
    });
    legs.filter((l) => l.walk).forEach((l) => {
      const cached = cachedRoute(l.from, l.to);
      const line = L.polyline(cached || [l.from, l.to], {
        className: "map-route map-route--walk", weight: 5, dashArray: "0.1 9", lineCap: "round", interactive: false,
      }).addTo(S.routeLayer);
      if (!cached) {
        queueRoute(l.from, l.to, gen, (latlngs) => { if (gen === S.gen) line.setLatLngs(latlngs); });
      }
    });

    if (S.legend) {
      const both = legs.some((l) => l.walk) && legs.some((l) => !l.walk);
      if (S.legend.hidden === both) { S.legend.hidden = !both; scheduleLayout(); }
    }
  }

  const r5 = (x) => Math.round(x * 1e5) / 1e5;
  const routeKey = (a, b) => `route:${a.lat.toFixed(5)},${a.lng.toFixed(5)};${b.lat.toFixed(5)},${b.lng.toFixed(5)}`;
  const failedAt = new Map();

  function cachedRoute(a, b) {
    const v = Trip.store.get(routeKey(a, b), null);
    if (!v || !Array.isArray(v.c) || v.c.length < 2 || !(Date.now() - v.t < ROUTE_TTL)) return null;
    return withEnds(v.c, a, b);
  }
  /** router geometry snaps to the street; join it to the exact stop points */
  const withEnds = (c, a, b) => [[a.lat, a.lng], ...c, [b.lat, b.lng]];

  const routeQueue = [];
  let routeActive = 0, routeLastStart = 0, routePausedUntil = 0, routeTimer = null;

  function queueRoute(a, b, gen, done) {
    const key = routeKey(a, b);
    if (failedAt.has(key) && Date.now() - failedAt.get(key) < ROUTE_RETRY_AFTER) return;
    if (navigator.onLine === false || Date.now() < routePausedUntil) return;
    routeQueue.push({ a, b, gen, done, key });
    pumpRoutes();
  }

  function pumpRoutes() {
    if (routeTimer) return;
    while (routeActive < ROUTE_CONCURRENCY && routeQueue.length) {
      if (Date.now() < routePausedUntil) { routeQueue.length = 0; return; }
      const wait = routeLastStart + ROUTE_GAP - Date.now();
      if (wait > 0) {
        routeTimer = setTimeout(() => { routeTimer = null; pumpRoutes(); }, wait);
        return;
      }
      const job = routeQueue.shift();
      if (job.gen !== S.gen) continue;
      const cached = cachedRoute(job.a, job.b);   // another day may have fetched it meanwhile
      if (cached) { job.done(cached); continue; }
      routeActive++;
      routeLastStart = Date.now();
      fetchRoute(job)
        .then((c) => job.done(withEnds(c, job.a, job.b)))
        .catch((err) => {                            // keep the straight dotted line
          failedAt.set(job.key, Date.now());
          if (err && err.pause) { routePausedUntil = Date.now() + err.pause; routeQueue.length = 0; }
        })
        .finally(() => { routeActive--; pumpRoutes(); });
    }
  }

  async function fetchRoute({ a, b, key }) {
    const ctrl = window.AbortController ? new AbortController() : null;
    const timer = setTimeout(() => ctrl && ctrl.abort(), ROUTE_TIMEOUT);
    try {
      const url = `${ROUTER}${a.lng.toFixed(6)},${a.lat.toFixed(6)};${b.lng.toFixed(6)},${b.lat.toFixed(6)}` +
        "?overview=full&geometries=geojson";
      let res;
      try {
        res = await fetch(url, ctrl ? { signal: ctrl.signal } : undefined);
      } catch (err) {
        // timeout: just this leg. Refused / offline: give the router a rest.
        if (err && err.name !== "AbortError") err.pause = ROUTE_PAUSE;
        throw err;
      }
      if (!res.ok) {
        const err = new Error("router HTTP " + res.status);
        if (res.status === 429 || res.status >= 500) {
          const after = parseInt(res.headers.get("Retry-After"), 10);
          err.pause = Number.isFinite(after) && after > 0 ? Math.min(after * 1000, 30 * 60 * 1000) : ROUTE_PAUSE;
        }
        throw err;
      }
      const data = await res.json();
      const route = data && data.code === "Ok" && data.routes && data.routes[0];
      const coords = route && route.geometry && route.geometry.coordinates;
      if (!Array.isArray(coords) || coords.length < 2) throw new Error("no route");
      // a walk that is wildly longer than the straight line is a router glitch: keep the straight line
      const straight = Trip.geo.distance(a, b);
      if (route.distance > straight * 4 + 800) throw new Error("implausible route");
      const c = coords.filter((x) => Array.isArray(x) && Number.isFinite(x[0]) && Number.isFinite(x[1]))
        .map(([lng, lat]) => [r5(lat), r5(lng)]);
      if (c.length < 2) throw new Error("no route");
      Trip.store.set(key, { t: Date.now(), c });
      return c;
    } finally {
      clearTimeout(timer);
    }
  }

  /* ══════════════════════════════════════════════════════════════
     label placement (greedy, container pixels)
     ══════════════════════════════════════════════════════════════
     Phase 1: plates stay on their point unless they would cover an earlier plate
              (home first, then stop order). Crowded plates become callouts: a dot on
              the point and a leader to a [plate|label] tag placed nearby.
     Phase 2: for each marker, try label positions right, left, below, above, then
              offset variants, then further out with a leader; take the first that hits
              nothing (plates, labels, leaders, map controls) and stays on screen.
              Several runs (orders x full/truncated names); keep the cleanest.              */

  function scheduleLayout() {
    if (S.layoutQueued) return;
    S.layoutQueued = true;
    requestAnimationFrame(() => { S.layoutQueued = false; safe(layoutLabels)(); });
  }

  function layoutLabels() {
    const map = S.map;
    if (!map || !S.entries.length) return;
    const W = S.el.clientWidth, H = S.el.clientHeight;
    if (!W || !H) return;
    const entries = S.entries.filter((e) => e.root && e.root.isConnected);
    if (!entries.length) return;

    // measure (two reflows in total)
    for (const e of entries) e.label.classList.remove("is-trunc");
    for (const e of entries) {
      e.wF = e.label.offsetWidth; e.lh = e.label.offsetHeight;
      e.pw = e.plate.offsetWidth; e.ph = e.plate.offsetHeight;
    }
    for (const e of entries) e.label.classList.add("is-trunc");
    for (const e of entries) e.wT = Math.min(e.label.offsetWidth, e.wF);
    if (!entries.some((e) => e.wF && e.pw)) return;

    const mapRect = S.el.getBoundingClientRect();
    const obstacles = [];
    S.el.querySelectorAll(".leaflet-control").forEach((c) => {
      if (c.hidden || !c.offsetWidth) return;
      const r = c.getBoundingClientRect();
      obstacles.push({ r: R(r.left - mapRect.left, r.top - mapRect.top, r.width, r.height), owner: null });
    });

    for (const e of entries) {
      const p = map.latLngToContainerPoint(e.latlng);
      e.cx = Math.round(p.x); e.cy = Math.round(p.y);
      e.onScreen = e.cx >= 0 && e.cx <= W && e.cy >= 0 && e.cy <= H;
    }

    // phase 1: who keeps its plate on its point
    const anchored = [];
    const byOrder = entries.slice().sort((a, b) => a.order - b.order);   // home (0) first
    for (const e of byOrder) {
      const r = plateRect(e);
      e.displaced = anchored.some((o) => overlap(r, o, PLATE_GAP) > 0);
      if (!e.displaced) anchored.push(r);
    }
    const fixed = obstacles.slice();
    for (const e of entries) {
      fixed.push({ r: e.displaced ? R(e.cx - 6, e.cy - 6, 12, 12) : plateRect(e), owner: e });
    }

    // plates a label must not sit closer to than to its own (keeps labels unambiguous)
    const plates = entries.map((e) => ({ r: e.displaced ? R(e.cx - 6, e.cy - 6, 12, 12) : plateRect(e), owner: e }));

    // orders to try: stop order, most-crowded first, reversed, and a few fixed shuffles
    for (const e of entries) {
      e.crowd = entries.filter((o) => o !== e && Math.abs(o.cx - e.cx) < 140 && Math.abs(o.cy - e.cy) < 60).length;
    }
    const orders = [
      byOrder,
      byOrder.slice().sort((a, b) => b.crowd - a.crowd || a.order - b.order),
      byOrder.slice().sort((a, b) => a.cy - b.cy || a.cx - b.cx),           // top to bottom: callouts stack without crossing
      byOrder.slice().reverse(),
    ];
    const rnd = mulberry32(7);
    for (let i = 0; i < 5; i++) orders.push(shuffle(byOrder.slice(), rnd));

    let best = null;
    for (const order of orders) {
      for (const trunc of [false, true]) {
        const run = placeAll(order, trunc, fixed, plates, W, H);
        if (!best || run.score < best.score) best = run;
        if (best.score < 1) break;               // perfect: full names, no leaders, nothing hit
      }
      if (best.score < 1) break;
    }
    applyLayout(entries, best);
    if (DEBUG) {
      window.__mapLayout = {
        W, H, score: best.score, runs: orders.length,
        items: entries.map((e) => {
          const c = best.result.get(e);
          return { name: e.name, cx: e.cx, cy: e.cy, displaced: e.displaced, cost: c && c.cost, label: c && c.label, plate: c && c.plate, leader: !!(c && c.leader), trunc: c && c.trunc };
        }),
        obstacles: fixed.filter((o) => !o.owner).map((o) => o.r),
      };
    }
  }

  function mulberry32(a) {
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(a, rnd) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function rectDist(a, b) {
    const dx = Math.max(0, a.x - (b.x + b.w), b.x - (a.x + a.w));
    const dy = Math.max(0, a.y - (b.y + b.h), b.y - (a.y + a.h));
    return Math.hypot(dx, dy);
  }

  const R = (x, y, w, h) => ({ x, y, w, h });
  const plateRect = (e) => R(e.cx - e.pw / 2, e.cy - e.ph / 2, e.pw, e.ph);

  function overlap(a, b, m) {
    const w = Math.min(a.x + a.w + m, b.x + b.w) - Math.max(a.x - m, b.x);
    if (w <= 0) return 0;
    const hh = Math.min(a.y + a.h + m, b.y + b.h) - Math.max(a.y - m, b.y);
    return hh <= 0 ? 0 : w * hh;
  }
  function outside(r, W, H, m) {
    const ix = Math.max(0, Math.min(r.x + r.w, W - m) - Math.max(r.x, m));
    const iy = Math.max(0, Math.min(r.y + r.h, H - m) - Math.max(r.y, m));
    return r.w * r.h - ix * iy;
  }
  /** does segment s cross rect r (inflated by m)? Liang–Barsky */
  function segHitsRect(s, r, m) {
    const dx = s.x2 - s.x1, dy = s.y2 - s.y1;
    const p = [-dx, dx, -dy, dy];
    const q = [s.x1 - (r.x - m), r.x + r.w + m - s.x1, s.y1 - (r.y - m), r.y + r.h + m - s.y1];
    let t0 = 0, t1 = 1;
    for (let i = 0; i < 4; i++) {
      if (p[i] === 0) { if (q[i] < 0) return false; continue; }
      const t = q[i] / p[i];
      if (p[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
      else { if (t < t0) return false; if (t < t1) t1 = t; }
    }
    return t0 < t1;
  }
  function segsCross(a, b) {
    const d = (x1, y1, x2, y2, x, y) => (x2 - x1) * (y - y1) - (y2 - y1) * (x - x1);
    const d1 = d(b.x1, b.y1, b.x2, b.y2, a.x1, a.y1), d2 = d(b.x1, b.y1, b.x2, b.y2, a.x2, a.y2);
    const d3 = d(a.x1, a.y1, a.x2, a.y2, b.x1, b.y1), d4 = d(a.x1, a.y1, a.x2, a.y2, b.x2, b.y2);
    return d1 * d2 < 0 && d3 * d4 < 0;
  }
  /** closest point of rect r to (x, y) */
  const clampTo = (r, x, y) => ({ x: Math.max(r.x, Math.min(x, r.x + r.w)), y: Math.max(r.y, Math.min(y, r.y + r.h)) });

  const rad = (list) => list.map((a) => (a * Math.PI) / 180);
  const ANGLES = rad([0, 180, 90, 270, 35, -35, 145, -145, 60, -60, 120, -120]);
  // callouts: every 15 degrees, sideways first
  const ANGLES_FINE = rad([0, 180, 15, -15, 165, -165, 30, -30, 150, -150, 45, -45, 135, -135,
    60, -60, 120, -120, 75, -75, 105, -105, 90, 270]);

  /** put a box of w x h next to anchor point (ax, ay), on the side facing away from the marker */
  function boxAt(ax, ay, cos, sin, w, hh) {
    if (cos > 0.4) return R(ax, ay - hh / 2, w, hh);
    if (cos < -0.4) return R(ax - w, ay - hh / 2, w, hh);
    return R(ax - w / 2, sin > 0 ? ay : ay - hh, w, hh);
  }

  /** candidate placements for one marker, best first */
  /** angles with the roomier side of the map first (a marker near the right edge looks left first) */
  function sideFirst(list, cx, W) {
    if (cx > W * 0.4 && cx < W * 0.6) return list;
    const wantLeft = cx >= W * 0.6;
    const good = (a) => (Math.cos(a) < -0.01) === wantLeft || Math.abs(Math.cos(a)) < 0.01;
    return list.filter(good).concat(list.filter((a) => !good(a)));
  }

  function candidates(e, trunc, W) {
    const out = [];
    const widths = trunc || e.wF <= e.wT ? [e.wT] : [e.wF, e.wT];
    const { cx, cy, pw, ph, lh } = e;
    const g = LABEL_GAP;
    const angles = sideFirst(ANGLES, cx, W), anglesFine = sideFirst(ANGLES_FINE, cx, W);

    if (!e.displaced) {
      // near: label touching the plate
      for (const w of widths) {
        const Rx = cx + pw / 2 + g, Lx = cx - pw / 2 - g - w;
        const By = cy + ph / 2 + g, Ay = cy - ph / 2 - g - lh;
        const my = cy - lh / 2, mx = cx - w / 2, s = Math.round(lh * 0.65);
        const t = w < e.wF;
        [
          [Rx, my], [Lx, my], [mx, By], [mx, Ay],
          [Rx, my - s], [Rx, my + s], [Lx, my - s], [Lx, my + s],
          [cx - pw / 2, By], [cx + pw / 2 - w, By], [cx - pw / 2, Ay], [cx + pw / 2 - w, Ay],
        ].forEach(([x, y]) => out.push({ label: R(x, y, w, lh), trunc: t }));
      }
      // far: label further out, joined by a leader
      for (const d of [14, 30, 50, 76]) {
        for (const w of widths) {
          for (const a of angles) {
            const cos = Math.cos(a), sin = Math.sin(a);
            const rad = (Math.abs(cos) > 0.4 ? pw / 2 : ph / 2) + g + d;
            const label = boxAt(cx + rad * cos, cy + rad * sin, cos, sin, w, lh);
            const end = clampTo(label, cx, cy);
            out.push({ label, trunc: w < e.wF, leader: { x1: cx, y1: cy, x2: end.x, y2: end.y }, len: d });
          }
        }
      }
    } else {
      // crowded: a [plate|label] tag beside the point, joined by a leader from the dot
      for (const d of [20, 32, 46, 62, 82, 106, 134, 166, 200]) {
        for (const w of widths) {
          for (const a of anglesFine) {
            const cos = Math.cos(a), sin = Math.sin(a);
            const tw = pw + g + w, th = Math.max(ph, lh);
            const tag = boxAt(cx + d * cos, cy + d * sin, cos, sin, tw, th);
            const left = cos < -0.4;                      // tag on the left: plate on its right end
            const plate = R(left ? tag.x + tag.w - pw : tag.x, tag.y + (th - ph) / 2, pw, ph);
            const label = R(left ? tag.x : tag.x + pw + g, tag.y + (th - lh) / 2, w, lh);
            const end = clampTo(plate, cx, cy);
            out.push({ label, plate, trunc: w < e.wF, leader: { x1: cx, y1: cy, x2: end.x, y2: end.y }, len: d });
          }
        }
      }
    }
    return out;
  }

  function placeAll(order, trunc, fixed, plates, W, H) {
    const placed = [];     // {r}
    const leaders = [];    // segments
    const result = new Map();
    let score = 0;

    for (const e of order) {
      let best = null, bestCost = Infinity;
      for (const c of candidates(e, trunc, W)) {
        const rects = c.plate ? [c.label, c.plate] : [c.label];
        let hit = 0;
        for (const r of rects) {
          for (const o of fixed) if (o.owner !== e) hit += overlap(r, o.r, 2);
          for (const o of placed) hit += overlap(r, o.r, 2);
          for (const l of leaders) if (segHitsRect(l, r, 1)) hit += 80;
        }
        if (c.leader) {
          // inside a tight cluster the first few px of a leader always cross a neighbour's dot: ignore them
          const L0 = c.leader, len = Math.hypot(L0.x2 - L0.x1, L0.y2 - L0.y1) || 1, k = Math.min(16, len / 2) / len;
          const tail = { x1: L0.x1 + (L0.x2 - L0.x1) * k, y1: L0.y1 + (L0.y2 - L0.y1) * k, x2: L0.x2, y2: L0.y2 };
          for (const o of fixed) if (o.owner !== e && segHitsRect(tail, o.r, 1)) hit += 80;
          for (const o of placed) if (segHitsRect(c.leader, o.r, 1)) hit += 80;
          for (const l of leaders) if (segsCross(c.leader, l)) hit += 80;
        }
        // ambiguous: the label sits about as close to another plate as to its own
        if (!c.plate) {
          const own = c.leader ? 0 : LABEL_GAP;
          for (const o of plates) if (o.owner !== e && rectDist(c.label, o.r) < own + 7) hit += 40;
        }
        const off = e.onScreen ? rects.reduce((s, r) => s + outside(r, W, H, 3), 0) : 0;
        if (!hit && !off) { best = c; bestCost = 0; break; }    // first fit wins
        const cost = hit * 4 + off * 12;          // a clipped label is worse than a small overlap
        if (cost < bestCost) { best = c; bestCost = cost; }
      }
      if (!best) continue;
      best.cost = bestCost;
      placed.push({ r: best.label });
      if (best.plate) placed.push({ r: best.plate });
      if (best.leader) leaders.push(best.leader);
      result.set(e, best);
      score += bestCost * 1000 + (best.trunc ? 25 : 0) + (best.leader ? 15 + best.len * 0.5 : 0);
    }
    return { result, score };
  }

  function applyLayout(entries, run) {
    for (const e of entries) {
      const c = run && run.result.get(e);
      if (!c) continue;
      const px = (v, o) => Math.round(v - o) + "px";
      const plate = c.plate || plateRect(e);
      e.plate.style.transform = `translate(${px(plate.x, e.cx)}, ${px(plate.y, e.cy)})`;
      e.label.style.transform = `translate(${px(c.label.x, e.cx)}, ${px(c.label.y, e.cy)})`;
      e.label.classList.toggle("is-trunc", !!c.trunc);
      e.root.classList.toggle("is-displaced", !!c.plate);
      e.root.classList.add("is-placed");
      setZ(e);
      if (c.leader) {
        const dx = c.leader.x2 - c.leader.x1, dy = c.leader.y2 - c.leader.y1;
        e.leader.style.width = Math.round(Math.hypot(dx, dy)) + "px";
        e.leader.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
        e.leader.hidden = false;
      } else {
        e.leader.hidden = true;
      }
    }
  }

  /* ══════════════════════════════════════════════════════════════
     stop:open: highlight, then bring it into view above the sheet
     ══════════════════════════════════════════════════════════════ */
  function openStop(id) {
    S.openId = id;
    applyStates();
    const e = entryFor(id);
    if (!e || !S.map) return;
    requestAnimationFrame(safe(() => focusEntry(e)));
  }

  /** the part of #map (container y range) that is on screen and not under the sheet */
  function visibleBand() {
    const rect = S.el.getBoundingClientRect();
    const vh = window.innerHeight || document.documentElement.clientHeight;
    let coverTop = vh * (1 - SHEET_COVER);
    if (window.innerWidth >= 900) {
      // wide layouts may put the sheet beside the map: only count it if it overlaps horizontally
      const sheet = document.querySelector("#sheet-root > *");
      const sr = sheet && sheet.getBoundingClientRect();
      if (sr && sr.width && (sr.right <= rect.left || sr.left >= rect.right)) coverTop = vh;
    }
    const top = Math.max(rect.top, 0), bottom = Math.min(rect.bottom, coverTop, vh);
    return { top: top - rect.top, bottom: bottom - rect.top };
  }

  function focusEntry(e) {
    const map = S.map;
    const size = map.getSize();
    if (!size.x || !size.y) return;

    // zoom in only when the marker is lost in a crowd (its plate would overlap another)
    let z = map.getZoom();
    const others = S.entries.filter((o) => o !== e);
    const crowded = (zz) => {
      const p = map.project(e.latlng, zz);
      return others.some((o) => {
        const q = map.project(o.latlng, zz);
        return Math.abs(p.x - q.x) < (e.pw || 30) + PLATE_GAP && Math.abs(p.y - q.y) < (e.ph || 30) + PLATE_GAP;
      });
    };
    if (crowded(z)) {
      let zz = Math.ceil(z);
      while (zz < 18 && crowded(zz)) zz++;
      z = Math.max(z, Math.min(zz, 18));
    }

    const band = visibleBand();
    const bandOk = band.bottom - band.top >= 44;
    const target = L.point(size.x / 2, bandOk ? (band.top + band.bottom) / 2 : size.y / 2);

    if (z === map.getZoom()) {
      const p = map.latLngToContainerPoint(e.latlng);
      const inBand = bandOk ? p.y >= band.top + 20 && p.y <= band.bottom - 20 : p.y >= 30 && p.y <= size.y - 30;
      if (inBand && p.x >= 40 && p.x <= size.x - 70) return;   // already in view: don't move the map
    }
    const centre = map.unproject(map.project(e.latlng, z).subtract(target.subtract(size.divideBy(2))), z);
    map.setView(centre, z, { animate: !reducedMotion });
  }

  /* ══════════════════════════════════════════════════════════════
     live position
     ══════════════════════════════════════════════════════════════ */
  function onPosition(pos) {
    if (!S.map) return;
    if (!pos || !Number.isFinite(pos.lat) || !Number.isFinite(pos.lng)) {
      if (S.me) { S.me.remove(); S.meAcc.remove(); S.me = S.meAcc = null; }
      return;
    }
    const ll = [pos.lat, pos.lng];
    const acc = Math.min(Math.max(+pos.accuracy || 0, 0), 3000);
    if (!S.me) {
      S.meAcc = L.circle(ll, { radius: acc, className: "map-me-acc", interactive: false, weight: 1 }).addTo(S.map);
      S.me = L.marker(ll, {
        pane: "map-me", interactive: false, keyboard: false,
        icon: L.divIcon({ className: "map-me", html: '<span class="map-me__dot"></span>', iconSize: [22, 22] }),
      }).addTo(S.map);
    } else {
      S.me.setLatLng(ll);
      S.meAcc.setLatLng(ll).setRadius(acc);
    }
    if (S.locatePending) {
      S.locatePending = false;
      panToMe();
    }
  }

  function panToMe() {
    const p = Trip.state.position;
    if (!p || !S.map) return;
    S.map.setView([p.lat, p.lng], Math.max(S.map.getZoom(), 16), { animate: !reducedMotion });
  }

  function onLocateClick() {
    const status = Trip.state.positionStatus;
    if (Trip.state.position && finite(Trip.state.position)) {
      panToMe();
      return;
    }
    if (status === "denied") {
      Trip.toast("Location is blocked. Allow it for this site in your browser settings, then try again.");
    } else if (status === "unavailable") {
      Trip.toast("Your location isn't available right now. Try again outdoors.");
    }
    S.locatePending = true;
    updateLocateButton(status);
    Trip.emit("position:request", {});
  }

  const LOCATE_TITLES = {
    denied: "Location is blocked. Allow it in your browser settings.",
    unavailable: "Your location isn't available right now.",
    error: "Couldn't get your location. Tap to try again.",
    prompt: "Waiting for location permission",
  };

  function updateLocateButton(status) {
    const btn = S.locateBtn;
    if (!btn) return;
    const off = status === "denied" || status === "unavailable";
    const waiting = !Trip.state.position && (status === "prompt" || (S.locatePending && status === "watching"));
    btn.classList.toggle("is-off", off);
    btn.classList.toggle("is-error", status === "error");
    btn.classList.toggle("is-active", status === "watching" && !!Trip.state.position);
    btn.classList.toggle("is-waiting", !!waiting);
    btn.innerHTML = icon(off ? "location-off" : "location");
    const title = LOCATE_TITLES[status] || "Show my location";
    btn.title = title;
    btn.setAttribute("aria-label", status in LOCATE_TITLES ? "Show my location. " + title : "Show my location");
  }

  Trip.Map = { init };
})();
