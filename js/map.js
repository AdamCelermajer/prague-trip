/*
  map.js: the day map (Leaflet 1.9, global L). Owner: A2/B2 (map).
  Trip.Map = { init }. Does nothing at load time; init() subscribes to Trip events and renders into #map.

  - day:select  -> numbered stop tags, the home tag, the day's route, then the first view:
                   all stops if they fit without crowding, else the stops around the next one
                   (now/next target, or the first stop), with a "Show all stops" button
  - basemap     -> OpenStreetMap raster tiles at once; then MapLibre GL + OpenFreeMap vector tiles are
                   loaded in the background and replace them (light "positron" / dark "fiord", switched on
                   theme:change). No WebGL, CDN down, or no style within 6 s: the raster tiles stay (crisp
                   whole zooms, dark mode by an inverted filter).
  - tags        -> stops within 50 m share one tag ("5–6 Infinit Step"); a stop for one
                   person only carries a who chip ("Adam" / "Gal")
  - labels      -> greedy collision-free placement in pixel space (re-run on zoom / resize / font load).
                   Zoomed out ("Show all stops", or below zoom 15) only the number plates show, plus the
                   label of the now/next and the opened stop. A label never covers a plate or a map control:
                   it is left out instead.
  - Google Maps -> "Route in Google Maps" button (bottom right): the next stops of this day for this
                   phone, from where you are (Trip.links.route); another day: its first stops from the apartment
  - routes      -> walk legs: straight lines first, then FOSSGIS walking geometry (cached 30 days in
                   Trip.store); tram / taxi legs: dashed straight lines. During a split hour each person's
                   branch is its own line: shared stop -> branch -> next shared stop.
  - me:change   -> the other person's stops and legs are dimmed (no label)
  - stop:open / stop:close / target:change / done:change -> marker states (target:change.also: the
                   other person's stop during a split hour is highlighted too, in their colour)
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
  /* Vector basemap: OpenFreeMap (keyless) drawn by MapLibre GL inside Leaflet (maplibre-gl-leaflet), so markers,
     lines and panes stay Leaflet's. Pinned versions from jsDelivr; styles, tiles, fonts and sprites all come
     from tiles.openfreemap.org. Loaded lazily after the first paint; never required. */
  const VECTOR = {
    css: "https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.2/dist/maplibre-gl.css",
    js: "https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.2/dist/maplibre-gl.js",
    plugin: "https://cdn.jsdelivr.net/npm/@maplibre/maplibre-gl-leaflet@0.1.4/leaflet-maplibre-gl.js",
    light: "https://tiles.openfreemap.org/styles/positron",
    dark: "https://tiles.openfreemap.org/styles/fiord",
    timeout: 6000,                           // no map drawn by then: keep the raster tiles
    attribution: '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> ' +
      '&copy; <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a> ' +
      '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
  };
  const ROUTER = "https://routing.openstreetmap.de/routed-foot/route/v1/driving/";
  const ROUTE_TTL = 30 * 24 * 3600 * 1000;   // 30 days
  const ROUTE_TIMEOUT = 8000;
  const ROUTE_CONCURRENCY = 1;
  const ROUTE_GAP = 800;                     // ms between request starts
  const ROUTE_RETRY_AFTER = 5 * 60 * 1000;   // a leg that failed isn't retried for 5 min
  const ROUTE_PAUSE = 2 * 60 * 1000;         // after a 429 / refused connection, no requests for 2 min
  const SHEET_COVER = 0.6;                   // the stop sheet covers the lower ~60% of the screen
  const FIT_PAD_TL = [34, 34];               // [left, top] px
  const FIT_PAD_BR = [62, 34];               // [right, bottom] px (right: the control column)
  const FIT_MAX_ZOOM = 17;
  const CROWD_OK = 1;                        // show all stops at first if at most this many plates must move aside
  const FOCUS_AHEAD = 3;                     // the close-up view: the focus stop and the next 3 stops...
  const FOCUS_MAX = 7;                       // ...(more to finish a split hour), never more than 7...
  const FOCUS_RADIUS = 1200;                 // ...and only stops within 1.2 km of the focus stop
  const SINGLE_ZOOM = 15.5;                  // close-up of a single place
  const SAME_PLACE = 50;                     // m: stops closer than this share one tag (Infinit Step: 28 m)
  const COMPACT_ZOOM = 15;                   // below this (or in "Show all stops"): plates only, few labels
  const CALLOUT_MAX = 64;                    // px: zoomed out, a crowded plate moves at most this far, else a dot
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

  /* who: "adam" / "gal" for a stop only one of you goes to, null for both */
  const whoOf = (s) => (s && s.who ? String(s.who).trim().toLowerCase() : null);
  const whoClass = (w) => String(w).replace(/[^a-z0-9-]/g, "");
  const meNow = () => { try { return Trip.store.me ? Trip.store.me() || "both" : "both"; } catch (_) { return "both"; } };
  const forMe = (s) => (Trip.forMe ? Trip.forMe(s) : true);
  const forMeWho = (w) => { const me = meNow(); return !w || me === "both" || w === me; };
  /** everyone named in a `who` anywhere in the trip: lower-case key -> name as written */
  let PEOPLE = null;
  function people() {
    if (PEOPLE) return PEOPLE;
    PEOPLE = new Map();
    Trip.days.forEach((d) => d.stops.forEach((s) => { const w = whoOf(s); if (w && !PEOPLE.has(w)) PEOPLE.set(w, String(s.who).trim()); }));
    return PEOPLE;
  }

  /* ── state ─────────────────────────────────────────────────── */
  const S = {
    el: null,          // #map
    map: null,
    tagLayer: null,
    routeLayer: null,
    legend: null,
    locateBtn: null,
    fitBtn: null,      // "Show all stops" / "Show the next stops"
    note: null,        // offline tiles note
    me: null,          // position marker
    meAcc: null,       // accuracy circle
    entries: [],       // markers of the current day
    legs: [],
    legLines: [],      // [{leg, line}]
    date: null,
    gen: 0,            // bumps on every day redraw (stale router answers are ignored)
    openId: null,
    targetId: null,
    targetAlso: [],    // the other person's now/next stop during a split hour (target:change.also)
    raster: null,      // the OSM tile layer (first paint, and the fallback)
    gl: null,          // the MapLibre layer once loading started
    glStyle: null,
    vector: "off",     // "off" | "loading" | "on" | "failed"
    vectorTimer: 0,
    gmaps: null,       // "Route in Google Maps" link
    gmapsHint: null,
    locatePending: false,
    needsFit: false,   // false, or the fit mode to run once the map has a size
    viewMode: "all",   // "all" | "focus" (stops around the next one) | "free" (moved by hand)
    fitMode: "auto",   // what the last fit asked for: "auto" | "all" | "focus"
    focusWin: null,    // the close-up ({entries, key, first}) or null
    winKey: null,
    crowdedAll: false, // all stops at once would crowd the plates
    programmatic: 0,   // >0 while this module moves the map
    userMoved: false,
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
    Trip.on("target:change", safe((d) => {
      d = d || {};
      S.targetId = d.id || null; S.targetState = d.state || null;
      S.targetAlso = Array.isArray(d.also) ? d.also.filter((id) => typeof id === "string" && id !== S.targetId) : [];
      applyStates();
      followPlan();
      updateRouteButton();
    }));
    Trip.on("done:change", safe(() => { applyStates(); updateRouteButton(); }));
    Trip.on("me:change", safe(() => { applyStates(); applyLegStates(); updateLegend(S.legs); followPlan(); updateRouteButton(); }));
    // theme:change: shell.js sets data-theme in its own listener; read it once that has run
    Trip.on("theme:change", safe(() => setTimeout(safe(applyVectorTheme), 0)));
    if (window.matchMedia) {
      const mq = matchMedia("(prefers-color-scheme: dark)");
      const onScheme = safe(applyVectorTheme);
      if (mq.addEventListener) mq.addEventListener("change", onScheme); else if (mq.addListener) mq.addListener(onScheme);
    }
    Trip.on("position", safe(onPosition));
    Trip.on("position", safe(updateRouteButton));   // far from the next stop: the route rides instead of walking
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
    const vectorLikely = vectorWanted();
    const map = (S.map = L.map(S.el, {
      zoomControl: false,
      // vector tiles are sharp at any zoom; raster tiles only at whole zooms (set to 1 if vector fails)
      zoomSnap: vectorLikely ? 0.25 : 1,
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
    S.programmatic++;
    map.setView([Trip.home.lat, Trip.home.lng], 15);
    S.programmatic--;
    if (DEBUG) window.__tripMap = map;

    const tiles = (S.raster = L.tileLayer(TILES.url, {
      maxZoom: TILES.maxZoom,
      attribution: TILES.attribution,
      crossOrigin: true,
      keepBuffer: 2,
    })).addTo(map);
    tiles.on("tileload", () => { S.tiles.ok++; showTileNote(false); });
    tiles.on("tileerror", () => { S.tiles.err++; if (S.tiles.err >= 4 && S.tiles.ok === 0 && S.vector !== "on") showTileNote(true); });

    // your position: above the route lines, BELOW the stop plates (markerPane is 600), never takes taps
    const mePane = map.createPane("map-me");
    mePane.style.zIndex = 550;
    mePane.style.pointerEvents = "none";

    S.routeLayer = L.layerGroup().addTo(map);
    S.tagLayer = L.layerGroup().addTo(map);

    L.control.zoom({ position: "topright", zoomInTitle: "Zoom in", zoomOutTitle: "Zoom out" }).addTo(map);
    addLocateControl();
    addLegendControl();
    addNoteControl();
    addFitControl();
    addRouteControl();                  // bottom right, above the attribution

    // Desktop: wheel zoom only once the map has been clicked, so the page keeps scrolling.
    map.on("click", () => map.scrollWheelZoom.enable());
    S.el.addEventListener("mouseleave", () => map.scrollWheelZoom.disable());

    // Once you move the map yourself it stays put (no following the plan) and offers "Show all stops".
    map.on("dragstart", markMoved);
    map.on("zoomstart", () => { if (!S.programmatic) markMoved(); });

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

    // the vector basemap: after the first paint, in the background
    if (vectorLikely) {
      const start = safe(loadVector);
      if (document.readyState === "complete") setTimeout(start, 300);
      else window.addEventListener("load", () => setTimeout(start, 300), { once: true });
    } else {
      S.vector = "failed";
    }
  }

  /* ── vector basemap (MapLibre GL + OpenFreeMap), raster fallback ── */
  function hasWebGL() {
    try {
      const c = document.createElement("canvas");
      return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
    } catch (_) {
      return false;
    }
  }
  function vectorWanted() {
    if (Trip.params.has("raster")) return false;        // testing: ?raster
    return hasWebGL();
  }
  function isDark() {
    const t = document.documentElement.getAttribute("data-theme");
    if (t === "dark" || t === "light") return t === "dark";
    return !!(window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches);
  }
  const vectorStyle = () => (isDark() ? VECTOR.dark : VECTOR.light);

  function loadAsset(tag, url) {
    return new Promise((resolve, reject) => {
      const attr = tag === "script" ? "src" : "href";
      const old = document.querySelector(`${tag}[${attr}="${url}"]`);
      if (old && old.dataset.loaded) { resolve(); return; }
      const el = old || document.createElement(tag);
      el.addEventListener("load", () => { el.dataset.loaded = "1"; resolve(); }, { once: true });
      el.addEventListener("error", () => reject(new Error("could not load " + url)), { once: true });
      if (old) return;
      if (tag === "script") { el.src = url; el.async = true; el.crossOrigin = "anonymous"; }
      else { el.rel = "stylesheet"; el.href = url; el.crossOrigin = "anonymous"; }
      document.head.append(el);
    });
  }

  /** the style JSON, tuned for a city walk: street names from zoom 14.5 (positron only names small streets
      from 16, which left the Old Town blank), and no giant "Prague" label in the middle of the streets */
  const styleCache = new Map();
  function fetchStyle(url) {
    if (!styleCache.has(url)) {
      const p = fetch(url, { credentials: "omit" })
        .then((r) => { if (!r.ok) throw new Error("style HTTP " + r.status); return r.json(); })
        .then(tuneStyle);
      p.catch(() => styleCache.delete(url));
      styleCache.set(url, p);
    }
    return styleCache.get(url);
  }
  function tuneStyle(style) {
    if (!style || !Array.isArray(style.layers)) throw new Error("bad style");
    for (const l of style.layers) {
      const id = String(l.id || "");
      if (l.type !== "symbol") continue;
      if (/^highway[-_]name[-_](minor|other)$/.test(id)) l.minzoom = Math.min(l.minzoom == null ? 0 : l.minzoom, 13.5);
      if (/^highway[-_]name[-_]path$/.test(id)) l.minzoom = Math.min(l.minzoom == null ? 0 : l.minzoom, 14.5);
      if (/^(label|place)_city/.test(id)) l.maxzoom = Math.min(l.maxzoom == null ? 24 : l.maxzoom, 11);
    }
    return style;
  }

  function loadVector() {
    if (S.vector !== "off" || !S.map) return;
    if (navigator.onLine === false) { vectorFailed("offline"); return; }
    S.vector = "loading";
    S.vectorTimer = setTimeout(() => vectorFailed("timeout"), VECTOR.timeout);
    const url = vectorStyle();
    Promise.all([fetchStyle(url), loadAsset("link", VECTOR.css), loadAsset("script", VECTOR.js)])
      .then(([style]) => loadAsset("script", VECTOR.plugin).then(() => startVector(url, style)))
      .catch((err) => vectorFailed(err && err.message));
  }

  function startVector(url, styleJson) {
    if (S.vector !== "loading") return;
    const factory = (window.MaplibreGLLeaflet && window.MaplibreGLLeaflet.maplibreGL) || L.maplibreGL;
    if (!window.maplibregl || typeof factory !== "function") { vectorFailed("no maplibre"); return; }
    const gl = factory({
      style: styleJson,
      interactive: false,
      attributionControl: { customAttribution: VECTOR.attribution },
      fadeDuration: reducedMotion ? 0 : 150,
    });
    S.gl = gl;
    S.glStyle = url;
    gl.addTo(S.map);
    if (DEBUG) window.__tripGL = gl;
    const box = gl.getContainer();
    if (box) box.classList.add("map-gl", "is-loading");   // hidden until it has drawn: the raster tiles show meanwhile
    const glMap = gl.getMaplibreMap();
    if (!glMap) { vectorFailed("no gl map"); return; }
    let warned = false;
    glMap.on("error", (ev) => {                           // a failed tile: say it once, quietly
      if (!warned) { warned = true; console.warn("[Map] vector map:", ev && ev.error && ev.error.message); }
    });
    glMap.on("webglcontextlost", () => vectorFailed("webgl context lost"));
    // Swap only once vector tiles have really arrived: MapLibre fires "load" even when its tile source failed
    // (offline, blocked), and an empty vector map must not replace working raster tiles.
    let tilesOk = 0, styleLoaded = false;
    glMap.on("data", (ev) => { if (ev && ev.dataType === "source" && ev.tile) tilesOk++; });
    const trySwap = safe(() => {
      if (S.gl !== gl || S.vector !== "loading" || !styleLoaded || !tilesOk) return;
      clearTimeout(S.vectorTimer);
      S.vector = "on";
      if (box) box.classList.remove("is-loading");
      S.el.classList.add("map--vector");
      showTileNote(false);
      applyVectorTheme();                       // the theme may have changed while it loaded
      // the raster tiles go once the vector map has faded in
      setTimeout(safe(() => {
        if (S.vector === "on" && S.raster && S.map.hasLayer(S.raster)) S.map.removeLayer(S.raster);
      }), reducedMotion ? 0 : 400);
    });
    glMap.once("load", () => { styleLoaded = true; trySwap(); });
    glMap.on("idle", trySwap);
  }

  function vectorFailed(why) {
    if (S.vector === "failed") return;
    const was = S.vector;
    S.vector = "failed";
    clearTimeout(S.vectorTimer);
    if (why) console.warn("[Map] keeping the raster map:", why);
    S.el.classList.remove("map--vector");
    if (S.raster && !S.map.hasLayer(S.raster)) S.raster.addTo(S.map);
    if (S.gl) {
      const gl = S.gl;
      S.gl = null;
      try { S.map.removeLayer(gl); } catch (_) { /* already gone */ }
    }
    // raster tiles are only sharp at whole zooms
    S.map.options.zoomSnap = 1;
    if (was !== "off" && S.map.getZoom() % 1) {
      if (S.entries.length && !S.userMoved && !S.openId) fitDay(S.fitMode);
      else {
        S.programmatic++;
        try { S.map.setZoom(Math.round(S.map.getZoom()), { animate: false }); } finally { S.programmatic--; }
      }
    }
  }

  function applyVectorTheme() {
    if (!S.gl || S.vector === "failed") return;
    const style = vectorStyle();
    if (style === S.glStyle) return;
    const gl = S.gl;
    S.glStyle = style;
    fetchStyle(style).then(safe((json) => {
      const glMap = S.gl === gl && S.glStyle === style && gl.getMaplibreMap();
      if (glMap) glMap.setStyle(json, { diff: false });
    }), (err) => console.warn("[Map] map style:", err && err.message));
  }

  function refreshSize() {
    if (!S.map) return;
    S.programmatic++;
    try { S.map.invalidateSize({ pan: false }); } finally { S.programmatic--; }
    const size = S.map.getSize();
    if (!size.x || !size.y) return;
    if (S.needsFit) fitDay(S.needsFit);
    scheduleLayout();
  }

  function markMoved() {
    if (S.userMoved) return;
    S.userMoved = true;
    S.viewMode = "free";
    updateFitControl();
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
        const el = h("div", { class: "map-legend", hidden: true });
        L.DomEvent.disableClickPropagation(el);
        S.legend = el;
        return el;
      },
    });
    new Legend().addTo(S.map);
  }

  /** legend: walk / tram or taxi lines, optional stops (hollow plate), and each person's own branch
      (their line + the chip their stops carry on the map) */
  function updateLegend(legs) {
    const el = S.legend;
    if (!el) return;
    legs = legs || [];
    const swatch = (cls) =>
      '<svg class="map-legend__swatch" viewBox="0 0 30 10" width="30" height="10" aria-hidden="true">' +
      '<line class="' + cls + '" x1="3" y1="5" x2="27" y2="5"/></svg>';
    const walk = legs.some((l) => l.walk && !l.who), ride = legs.some((l) => !l.walk);
    const whos = [...people().keys()].filter((w) => legs.some((l) => l.who === w) || S.entries.some((e) => e.who === w));
    const optional = S.entries.some((e) => e.optional && !e.other);
    const show = (walk && ride) || whos.length > 0 || optional;
    el.textContent = "";
    if (show) {
      if (walk || whos.length) el.append(h("span", { class: "map-legend__row", html: swatch("map-legend__walk") }, "Walk"));
      if (ride) el.append(h("span", { class: "map-legend__row", html: swatch("map-legend__ride") }, "Tram or taxi"));
      if (optional) {
        el.append(h("span", { class: "map-legend__row" },
          h("span", { class: "map-legend__plate", "aria-hidden": "true" }), "Optional"));
      }
      if (whos.length) {
        whos.forEach((w) => el.append(h("span", { class: "map-legend__row", html: swatch("map-legend__walk map-legend__walk--" + whoClass(w)) },
          h("span", { class: "who-chip who-chip--" + whoClass(w) + " map-legend__chip" }, people().get(w)))));
      }
    }
    if (el.hidden === show) el.hidden = !show;
    liftLegend();
    scheduleLayout();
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

  /* "Show all stops" <-> "Show the next stops": a small text button, top left */
  function addFitControl() {
    const Fit = L.Control.extend({
      options: { position: "topleft" },
      onAdd() {
        const btn = h("button", { type: "button", class: "map-fit", hidden: true });
        btn.addEventListener("click", safe(() => fitDay(S.viewMode === "all" ? "focus" : "all")));
        L.DomEvent.disableClickPropagation(btn);
        L.DomEvent.disableScrollPropagation(btn);
        S.fitBtn = btn;
        return btn;
      },
    });
    new Fit().addTo(S.map);
  }

  function updateFitControl() {
    const btn = S.fitBtn;
    if (!btn) return;
    let text = null;
    if (S.viewMode === "all") {
      if (S.crowdedAll && S.focusWin) text = S.focusWin.first ? "Show the first stops" : "Show the next stops";
    } else if (S.entries.length > 1) {
      text = "Show all stops";
    }
    if (text && btn.textContent !== text) btn.textContent = text;
    if (btn.hidden !== !text) { btn.hidden = !text; scheduleLayout(); }
  }

  /* "Route in Google Maps": a link, bottom right (Leaflet stacks it above the attribution) */
  function addRouteControl() {
    const Route = L.Control.extend({
      options: { position: "bottomright" },
      onAdd() {
        const hint = h("span", { class: "map-gmaps__hint" });
        const a = h("a", { class: "map-gmaps", target: "_blank", rel: "noopener", hidden: true },
          h("span", { class: "map-gmaps__icon", html: icon("navigate") || icon("external") }),
          h("span", { class: "map-gmaps__text" }, h("span", { class: "map-gmaps__title" }, "Route in Google Maps"), hint));
        L.DomEvent.disableClickPropagation(a);
        L.DomEvent.disableScrollPropagation(a);
        S.gmaps = a;
        S.gmapsHint = hint;
        return a;
      },
    });
    new Route().addTo(S.map);
  }

  const MODE_TEXT = { walk: "walking", tram: "by tram", taxi: "by taxi" };

  /** what the Google Maps button covers: {block, label} or null.
      Today: the next stops for this phone from where you are (the now/next stop on, not done).
      Another day, or nothing left today: that day's first stops, from the apartment.
      With "Both" selected a split hour has no single route, so its stops are left out (the route goes on to
      where you meet again); pick Adam or Gal to get your own branch. */
  function routePlan() {
    const day = S.date && Trip.getDay(S.date);
    if (!day || !Trip.links || !Trip.links.routeBlocks) return null;
    const mine = day.stops.filter((s) => forMe(s) && finite(Trip.point(s)));
    if (!mine.length) return null;
    const both = meNow() === "both";
    const usable = (s) => !(both && whoOf(s));
    const now = Trip.time.now();
    let stops = [], fromHome = true;
    if (now.date === day.date) {
      const f = focusStop(day, mine);
      const i = Math.max(0, mine.indexOf(f));
      stops = mine.slice(i).filter((s) => usable(s) && !Trip.store.isDone(s.id));
      fromHome = false;
    }
    if (!stops.length) {
      stops = mine.filter(usable);
      while (stops.length && stops[0].home) stops.shift();   // you start at the apartment anyway
      fromHome = true;
    }
    if (!stops.length) return null;
    const block = fromHome
      ? Trip.links.routeBlocks(stops, { from: { lat: Trip.home.lat, lng: Trip.home.lng } })[0]
      : Trip.links.route(stops);
    if (!block || !block.url) return null;
    const nums = block.stops.map((s) => Trip.stopNumber(s));
    const how = block.mode === "walking" ? "walking" : block.mode === "driving" ? "by taxi" : "by tram";
    const what = (nums.length > 1 ? "Stops " : "Stop ") + numText(nums);
    const from = fromHome ? "from the apartment" : "from where you are";
    return { block, hint: what + " · " + how, aria: "Route in Google Maps: " + what.toLowerCase() + ", " + how + ", " + from };
  }

  function updateRouteButton() {
    const a = S.gmaps;
    if (!a) return;
    const plan = routePlan();
    if (plan) {
      if (a.getAttribute("href") !== plan.block.url) a.setAttribute("href", plan.block.url);
      if (S.gmapsHint.textContent !== plan.hint) S.gmapsHint.textContent = plan.hint;
      a.setAttribute("aria-label", plan.aria);
      a.title = plan.aria;
    }
    if (a.hidden !== !plan) { a.hidden = !plan; scheduleLayout(); }
  }

  /* ══════════════════════════════════════════════════════════════
     the day: markers, route, first view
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
    updateRouteButton();                // before fitting: the button takes room
    fitDay("auto");
  }

  /** "5–6" for [5, 6]; "2, 5" for [2, 5] */
  function numText(nums) {
    const n = nums.slice().sort((a, b) => a - b), out = [];
    for (let i = 0; i < n.length; i++) {
      let j = i;
      while (j + 1 < n.length && n[j + 1] === n[j] + 1) j++;
      out.push(j > i ? n[i] + "–" + n[j] : String(n[i]));
      i = j;
    }
    return out.join(", ");
  }

  /** one name for stops at the same place: their shared Google Maps place ("Infinit Step, ..."),
      else the longest run of words all their names share, else the first name */
  function placeName(stops) {
    const heads = stops.map((s) => String(s.maps || "").split(",")[0].trim());
    if (heads[0] && heads[0].length <= 30 && heads.every((x) => x === heads[0])) return heads[0];
    const names = stops.map((s) => String(s.name || ""));
    const words = names[0].split(/\s+/);
    let best = "";
    for (let i = 0; i < words.length; i++) {
      for (let j = words.length; j > i; j--) {
        const run = words.slice(i, j).join(" ").replace(/[\s:;,.–-]+$/, "");
        if (run.length > best.length && names.every((n) => n.includes(run))) best = run;
      }
    }
    return best.length >= 4 ? best : null;
  }

  /** the tag's number and name for the stops of a shared tag this phone shows (Trip.forMe): with "Adam"
      selected, Gal's shop next to the ice rink doesn't put her stop number on his plate */
  function tagText(e) {
    if (e.home || e.stops.length < 2) return { num: e.num, name: e.name };
    let shown = e.stops.filter((s) => forMe(s));
    if (!shown.length) shown = e.stops;
    const num = numText(shown.map((s) => Trip.stopNumber(s)));
    if (shown.length === 1) return { num, name: String(shown[0].name || "") };
    const common = placeName(shown);
    if (common) return { num, name: common };
    const lead = shown.find((s) => s.id === S.targetId || S.targetAlso.includes(s.id)) ||
      shown.find((s) => !Trip.store.isDone(s.id)) || shown[0];
    return { num, name: String(lead.name || "") + " +" + (shown.length - 1) };
  }

  function buildEntries(day) {
    const list = [];
    const homeStops = day.stops.filter((s) => s.home);
    const nums = homeStops.map((s) => Trip.stopNumber(s));
    list.push({
      key: "home", home: true, ids: homeStops.map((s) => s.id), stops: homeStops,
      latlng: L.latLng(Trip.home.lat, Trip.home.lng),
      num: null, order: 0, who: null,
      name: "Home",                    // not "Home 7": that reads like a house number (the plate gives the order)
      aria: "Home, " + Trip.home.name + (nums.length ? ", stop " + nums.join(" and ") : ""),
    });
    // back-to-back stops at (almost) the same point, for the same people, share one tag
    // (Infinit Step ping pong + wellness, Pinkas + the cemetery; not Gal's Suvenýr and the later ice rink 20 m away)
    const groups = [];
    day.stops.forEach((s) => {
      if (s.home) return;
      const p = Trip.point(s);
      if (!finite(p)) return;
      const g = groups[groups.length - 1];
      const prev = g && g.stops[g.stops.length - 1];
      if (g && Trip.geo.distance(g.p, p) < SAME_PLACE && whoOf(prev) === whoOf(s)) g.stops.push(s);
      else groups.push({ p, stops: [s] });
    });
    for (const g of groups) {
      const stops = g.stops, s0 = stops[0];
      const nums = stops.map((s) => Trip.stopNumber(s));
      const whos = [...new Set(stops.map(whoOf))];
      const who = whos.length === 1 ? whos[0] : null;
      const name = stops.length > 1 ? placeName(stops) || String(s0.name || "") + " +" + (stops.length - 1) : String(s0.name || "");
      const optional = stops.every((s) => s.optional);
      list.push({
        key: s0.id, home: false, ids: stops.map((s) => s.id), stops,
        latlng: L.latLng(g.p.lat, g.p.lng), num: numText(nums), order: Math.min(...nums),
        name, who, whoName: who ? String(s0.who).trim() : null, optional,
        aria: (stops.length > 1 ? "Stops " + nums.join(" and ") : "Stop " + nums[0]) + ", " + name +
          (stops.length > 1 ? ": " + stops.map((s) => s.name).join("; ") : "") +
          (who ? ", " + s0.who + " only" : "") + (optional ? ", optional" : ""),
      });
    }
    return list;
  }

  function addMarker(e) {
    const plate = h("span", {
      class: "plate-num map-tag__plate" + (e.home ? " plate-num--home" : ""),
      html: e.home ? icon("home") : null,
    }, e.home ? null : String(e.num));
    const who = e.who ? h("span", { class: "who-chip who-chip--" + whoClass(e.who) + " map-tag__who" },
      h("span", null, e.whoName.slice(0, 1), h("span", { class: "map-tag__who-rest" }, e.whoName.slice(1)))) : null;
    const text = h("span", { class: "map-tag__text" }, e.name);
    const label = h("span", { class: "map-tag__label", title: e.name }, who, text);
    const dot = h("span", { class: "map-tag__dot" });
    const leader = h("span", { class: "map-tag__leader" });
    const root = h("div", {
      class: "map-tag" + (e.home ? " map-tag--home" : "") + (e.optional ? " map-tag--optional" : "") +
        (e.who ? " map-tag--" + whoClass(e.who) : ""),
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
    Object.assign(e, { marker, root, plate, label, text, dot, leader });
  }

  /** a tag with several stops opens the now/next one, else the first one not done (yours first) */
  function tapEntry(e) {
    if (!e.stops.length) { Trip.toast(Trip.home.name + ", " + Trip.home.address); return; }
    const pick = e.stops.find((s) => s.id === S.targetId) || e.stops.find((s) => forMe(s) && S.targetAlso.includes(s.id)) ||
      e.stops.find((s) => forMe(s) && !Trip.store.isDone(s.id)) ||
      e.stops.find((s) => !Trip.store.isDone(s.id)) || e.stops[0];
    Trip.openStop(pick.id);
  }

  const entryFor = (id) => S.entries.find((e) => e.ids.includes(id)) || null;

  /** classes + stacking for done / open / target / the other person's stop */
  function applyStates() {
    let relayout = false;
    for (const e of S.entries) {
      if (!e.root) continue;
      const done = e.ids.length > 0 && e.ids.every((id) => Trip.store.isDone(id));
      const open = !!S.openId && e.ids.includes(S.openId);
      const target = !!S.targetId && e.ids.includes(S.targetId);
      // split hour, "Both": the other person's now/next stop is active too (ring in their colour)
      const other = e.stops.length > 0 && e.stops.every((s) => !forMe(s));
      const also = !target && !other && S.targetAlso.some((id) => e.ids.includes(id));
      const prio = other ? 0 : open ? 3 : target ? 2 : also ? 1 : 0;   // label + plate placement priority
      if (!!e.other !== other || (e.prio || 0) !== prio) relayout = true;
      e.other = other;
      e.prio = prio;
      e.root.classList.toggle("is-done", done);
      e.root.classList.toggle("is-open", open);
      e.root.classList.toggle("is-target", target || also);
      e.root.classList.toggle("is-also", also);
      e.root.classList.toggle("is-other", other);
      const t = tagText(e);
      if (!e.home && e.plate.textContent !== String(t.num)) { e.plate.textContent = String(t.num); relayout = true; }
      if (e.text.textContent !== t.name) { e.text.textContent = t.name; e.label.title = t.name; relayout = true; }
      setZ(e);
      const el = e.marker.getElement();
      if (el) {
        const state = target ? ", " + (S.targetState || "next") : also ? ", " + (S.targetState || "next") + " for " + (e.whoName || "the other person") : "";
        el.setAttribute("aria-label", e.aria + (done ? ", done" : "") + state + (other ? ", not on your plan" : ""));
      }
    }
    if (relayout) scheduleLayout();
  }

  /** open > target > normal > callouts (a callout's dot must never sit on top of another plate) > the other person's */
  function setZ(e) {
    const c = e.root.classList;
    e.marker.setZIndexOffset(c.contains("is-open") ? 2000 : c.contains("is-target") ? 1000 :
      c.contains("is-other") ? -2000 : c.contains("is-displaced") || c.contains("is-dotonly") ? -1000 : 0);
  }

  /* ── the first view ────────────────────────────────────────────
     All stops, unless that crowds the plates (Saturday's far cluster, the Old Town on a busy day).
     Then a close-up of the focus stop (now/next, else the first stop not done) and the stops after it,
     with a button to show all. The view follows the plan until you move the map yourself. */

  /** the stop the close-up is about */
  function focusStop(day, mine) {
    if (S.targetId) {
      const t = mine.find((s) => s.id === S.targetId);
      if (t) return t;
    }
    const open = mine.filter((s) => !Trip.store.isDone(s.id));
    const now = Trip.time.now();
    if (now.date === day.date) {
      const ahead = open.find((s) => {
        const end = Trip.stopEndMinutes ? Trip.stopEndMinutes(s) : null;
        const m = end != null ? end : Trip.stopSortMinutes(s);
        return m == null || m >= now.minutes;
      });
      return ahead || open[open.length - 1] || mine[mine.length - 1];
    }
    return open[0] || mine[0];
  }

  /** {entries, key, first} for the close-up, or null */
  function focusWindow() {
    const day = Trip.getDay(S.date);
    if (!day || !S.entries.length) return null;
    const mine = day.stops.filter((s) => forMe(s) && finite(Trip.point(s)));
    if (!mine.length) return null;
    const f = focusStop(day, mine);
    const i = mine.indexOf(f);
    const fp = Trip.point(f);
    const near = (s) => Trip.geo.distance(fp, Trip.point(s)) <= FOCUS_RADIUS;
    // a split hour is shown whole: start at its first stop
    let start = i;
    if (whoOf(f)) while (start > 0 && whoOf(mine[start - 1]) && near(mine[start - 1])) start--;
    const picked = mine.slice(start, i + 1);
    let ahead = 0;
    for (let j = i + 1; j < mine.length && picked.length < FOCUS_MAX; j++) {
      if (ahead >= FOCUS_AHEAD && !whoOf(picked[picked.length - 1])) break;   // enough, and not mid-split
      if (!near(mine[j])) break;
      picked.push(mine[j]);
      ahead++;
    }
    const entries = [];
    const add = (e) => { if (e && !entries.includes(e)) entries.push(e); };
    if (start === 0 && Trip.geo.distance(fp, Trip.home) <= FOCUS_RADIUS) add(S.entries.find((e) => e.home));
    picked.forEach((s) => add(entryFor(s.id)));
    if (!entries.length) return null;
    return { entries, first: start === 0, key: f.id + "|" + entries.map((e) => e.key).join(",") };
  }

  /** how many plates would have to move aside at zoom z (the same rule as the label layout) */
  function crowdAt(z) {
    const anchored = [];
    let n = 0;
    S.entries.filter((e) => !e.other).sort((a, b) => a.order - b.order).forEach((e) => {
      const p = S.map.project(e.latlng, z), w = e.pw || 28, hh = e.ph || 28;
      const r = R(p.x - w / 2, p.y - hh / 2, w, hh);
      if (anchored.some((o) => overlap(r, o, PLATE_GAP) > 0)) n++;
      else anchored.push(r);
    });
    return n;
  }

  /** fit; if a plate would sit under a control (the top-left button, the legend, the zoom column),
      fit again with more room on that side */
  function fitTo(bounds, maxZoom) {
    const map = S.map;
    const mr = S.el.getBoundingClientRect();
    const W = mr.width, H = mr.height;
    const boxes = [];
    S.el.querySelectorAll(".leaflet-control").forEach((el) => {
      if (el.hidden || !el.offsetWidth || el.classList.contains("leaflet-control-attribution")) return;
      const r = el.getBoundingClientRect();
      boxes.push({ l: r.left - mr.left, t: r.top - mr.top, r: r.right - mr.left, b: r.bottom - mr.top });
    });
    let pad = { t: FIT_PAD_TL[1], b: FIT_PAD_BR[1], l: FIT_PAD_TL[0], r: FIT_PAD_BR[0] };
    for (let pass = 0; pass < 4; pass++) {
      map.fitBounds(bounds, {
        paddingTopLeft: [pad.l, pad.t], paddingBottomRight: [pad.r, pad.b], maxZoom, animate: false,
      });
      const need = Object.assign({}, pad);
      for (const e of S.entries) {
        if (!bounds.contains(e.latlng)) continue;
        const p = map.latLngToContainerPoint(e.latlng);
        const mx = (e.pw || 28) / 2 + 4, my = (e.ph || 28) / 2 + 4;
        for (const c of boxes) {
          if (!(p.x > c.l - mx && p.x < c.r + mx && p.y > c.t - my && p.y < c.b + my)) continue;
          // move the plate out the cheapest way: below/above the control, or beside it
          const top = c.t < H / 2, left = c.l < W / 2;
          const v = top ? c.b + my : H - c.t + my, hz = left ? c.r + mx : W - c.l + mx;
          if (v <= hz) { if (top) need.t = Math.max(need.t, v); else need.b = Math.max(need.b, v); }
          else if (left) need.l = Math.max(need.l, hz); else need.r = Math.max(need.r, hz);
        }
      }
      if (need.t === pad.t && need.b === pad.b && need.l === pad.l && need.r === pad.r) break;
      pad = need;                                   // paddings only grow, so this settles
    }
  }

  /** the close-up, unless it would show (nearly) everything anyway */
  function usableWindow() {
    const win = focusWindow();
    return win && win.entries.length < S.entries.filter((e) => !e.other).length ? win : null;
  }

  /** mode: "auto" (all stops unless that crowds them), "all", or "focus" (the close-up) */
  function fitDay(mode) {
    const map = S.map;
    if (!map || !S.entries.length) return;
    mode = mode || "auto";
    const size = map.getSize();
    if (!size.x || !size.y) { S.needsFit = mode; return; }
    S.needsFit = false;

    const all = L.latLngBounds(S.entries.map((e) => e.latlng));
    const pad = L.point(FIT_PAD_TL).add(L.point(FIT_PAD_BR));
    const zAll = Math.min(map.getBoundsZoom(all, false, pad), FIT_MAX_ZOOM);
    S.crowdedAll = crowdAt(zAll) > CROWD_OK;
    const win = (S.focusWin = usableWindow());
    const focus = !!win && (mode === "focus" || (mode === "auto" && S.crowdedAll));

    S.fitMode = mode;
    S.viewMode = focus ? "focus" : "all";
    S.winKey = win ? win.key : null;
    S.userMoved = false;
    updateFitControl();               // before fitting: the button takes room

    S.programmatic++;
    try {
      if (focus) {
        const b = L.latLngBounds(win.entries.map((e) => e.latlng));
        const single = win.entries.length === 1 || b.getNorthEast().distanceTo(b.getSouthWest()) < SAME_PLACE;
        fitTo(b, single ? SINGLE_ZOOM : FIT_MAX_ZOOM);
      } else {
        fitTo(all, FIT_MAX_ZOOM);
      }
    } finally {
      S.programmatic--;
    }
    scheduleLayout();
  }

  /** the target or "who" changed: move the view along with the plan, unless you've moved the map */
  function followPlan() {
    if (!S.map || !S.entries.length || S.needsFit || S.userMoved) return;
    const win = usableWindow();
    if (S.fitMode === "all") {        // you asked for all stops: stay, just keep the button right
      S.focusWin = win;
      updateFitControl();
      return;
    }
    if ((win ? win.key : null) !== S.winKey) fitDay(S.fitMode);
  }

  /* ══════════════════════════════════════════════════════════════
     route: straight lines now, router geometry when it arrives
     ══════════════════════════════════════════════════════════════ */

  /** legs between consecutive stops. During a split hour (stops with `who`) each person walks their own
      branch: last shared stop -> their stops -> next shared stop. Legs carry `who` (null = together). */
  function buildLegs(day) {
    const legs = [];
    const push = (from, to, s, who) => {
      if (Trip.geo.distance(from, to) >= 5) legs.push({ from, to, walk: !s.mode || s.mode === "walk", who });
    };
    let shared = { lat: Trip.home.lat, lng: Trip.home.lng };
    let branch = new Map();            // who -> where their branch is now
    for (const s of day.stops) {
      const p = Trip.point(s);
      if (!finite(p)) continue;
      const who = whoOf(s);
      if (who) {
        push(branch.get(who) || shared, p, s, who);
        branch.set(who, p);
        continue;
      }
      if (branch.size) {
        // the split ends here: everyone comes from the end of their own branch (or the last shared stop)
        const from = new Map();
        for (const w of new Set([...people().keys(), ...branch.keys()])) {
          const q = branch.get(w) || shared, k = q.lat + "," + q.lng;
          if (!from.has(k)) from.set(k, { q, whos: [] });
          from.get(k).whos.push(w);
        }
        for (const { q, whos } of from.values()) push(q, p, s, whos.length === 1 ? whos[0] : null);
        branch = new Map();
      } else {
        push(shared, p, s, null);
      }
      shared = p;
    }
    return legs;
  }

  function drawRoute(day) {
    const legs = (S.legs = buildLegs(day));
    S.legLines = [];
    const cls = (l, kind) => "map-route map-route--" + kind + (l.who ? " map-route--who map-route--" + whoClass(l.who) : "");

    // quieter tram/taxi lines first, so walking dots sit on top; then shared walks, then each person's
    const gen = S.gen;
    legs.filter((l) => !l.walk).forEach((l) => {
      const line = L.polyline([l.from, l.to], {
        className: cls(l, "ride"), weight: 3, dashArray: "9 8", lineCap: "butt", interactive: false,
      }).addTo(S.routeLayer);
      S.legLines.push({ leg: l, line });
    });
    legs.filter((l) => l.walk).sort((a, b) => (a.who ? 1 : 0) - (b.who ? 1 : 0)).forEach((l) => {
      const cached = cachedRoute(l.from, l.to);
      const line = L.polyline(cached || [l.from, l.to], {
        className: cls(l, "walk"), weight: 5, dashArray: "0.1 9", lineCap: "round", interactive: false,
      }).addTo(S.routeLayer);
      S.legLines.push({ leg: l, line });
      if (!cached) {
        queueRoute(l.from, l.to, gen, (latlngs) => { if (gen === S.gen) line.setLatLngs(latlngs); });
      }
    });
    applyLegStates();
    updateLegend(legs);
  }

  /** the other person's branch is dimmed */
  function applyLegStates() {
    for (const { leg, line } of S.legLines) {
      const el = line.getElement && line.getElement();
      if (el) el.classList.toggle("map-route--other", !forMeWho(leg.who));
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
  const inflight = new Map();        // key -> callbacks waiting for a request already on its way
  let routeActive = 0, routeLastStart = 0, routePausedUntil = 0, routeTimer = null;

  function queueRoute(a, b, gen, done) {
    const key = routeKey(a, b);
    if (inflight.has(key)) { inflight.get(key).push(done); return; }
    if (failedAt.has(key) && Date.now() - failedAt.get(key) < ROUTE_RETRY_AFTER) return;
    if (navigator.onLine === false || Date.now() < routePausedUntil) return;
    if (routeQueue.some((j) => j.key === key)) return;   // the same leg twice in one day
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
      if (inflight.has(job.key)) { inflight.get(job.key).push(job.done); continue; }
      const waiting = [job.done];
      inflight.set(job.key, waiting);
      routeActive++;
      routeLastStart = Date.now();
      fetchRoute(job)
        .then((c) => { const ll = withEnds(c, job.a, job.b); waiting.forEach((fn) => safe(fn)(ll)); })
        .catch((err) => {                            // keep the straight dotted line
          failedAt.set(job.key, Date.now());
          if (err && err.pause) { routePausedUntil = Date.now() + err.pause; routeQueue.length = 0; }
        })
        .finally(() => { inflight.delete(job.key); routeActive--; pumpRoutes(); });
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
     Compact (zoomed out: "Show all stops", or below COMPACT_ZOOM): number plates only, plus the label
     of the opened stop and the now/next stop(s). Close up: every stop gets its label if it fits.
     Phase 1: plates stay on their point unless they would cover a plate placed before them
              (opened, now/next, then home and stop order). A crowded plate becomes a callout: a dot on
              the point and a leader to the plate placed nearby (zoomed out: within CALLOUT_MAX px,
              else just the dot; tap it to open the stop).
     Phase 2: for each marker, try label positions right, left, below, above, then offset variants,
              then further out with a leader; take the first that hits nothing and stays on screen.
              Hard rules: a label or callout never covers a plate, a dot, another label or a map control
              (legend, buttons). If no spot is left the label is left out.
              Several runs (orders x full/truncated names); keep the cleanest.                      */

  function scheduleLayout() {
    if (S.layoutQueued) return;
    S.layoutQueued = true;
    requestAnimationFrame(() => { S.layoutQueued = false; safe(layoutLabels)(); });
  }

  /** zoomed out: plates only (+ the opened and now/next labels) */
  function isCompact() {
    return (S.viewMode === "all" && S.fitMode === "all") || S.map.getZoom() < COMPACT_ZOOM - 0.01;
  }

  function layoutLabels() {
    const map = S.map;
    if (!map || !S.entries.length) return;
    const W = S.el.clientWidth, H = S.el.clientHeight;
    if (!W || !H) return;
    const entries = S.entries.filter((e) => e.root && e.root.isConnected);
    if (!entries.length) return;
    liftLegend();

    const compact = isCompact();
    S.el.classList.toggle("map--compact", compact);
    for (const e of entries) e.wantLabel = !e.other && (!compact || (e.prio || 0) > 0);

    // measure (two reflows in total), with full who chips ("Adam") first
    S.el.classList.remove("map--who-short");
    measureLabels(entries);
    if (!entries.some((e) => !e.other && e.pw)) return;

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

    // phase 1: who keeps its plate on its point. The other person's stops (no label) come last and
    // shrink to a dot where they would cover a plate. Stops off the map get no label.
    const active = entries.filter((e) => !e.other && e.onScreen), ghosts = entries.filter((e) => e.other);
    for (const e of entries) if (!e.other && !e.onScreen) { e.displaced = false; e.dotOnly = false; }
    const anchored = [];
    const byPrio = (a, b) => (b.prio || 0) - (a.prio || 0) || a.order - b.order;
    const byOrder = active.slice().sort(byPrio);   // opened, now/next, then home (0) and stop order
    for (const e of byOrder) {
      const r = plateRect(e);
      e.displaced = anchored.some((o) => overlap(r, o, PLATE_GAP) > 0);
      e.dotOnly = false;
      if (!e.displaced) anchored.push(r);
    }
    for (const e of ghosts.sort((a, b) => a.order - b.order)) {
      const r = plateRect(e);
      e.displaced = false;
      e.dotOnly = anchored.some((o) => overlap(r, o, PLATE_GAP) > 0);
      if (!e.dotOnly) anchored.push(r);
    }
    const spot = (e) => (e.dotOnly ? R(e.cx - 5, e.cy - 5, 10, 10) : e.displaced ? R(e.cx - 6, e.cy - 6, 12, 12) : plateRect(e));
    const fixed = obstacles.slice();
    for (const e of entries) fixed.push({ r: spot(e), owner: e });

    // plates a label must not sit closer to than to its own (keeps labels unambiguous)
    const plates = entries.map((e) => ({ r: spot(e), owner: e }));

    // orders to try (the opened and now/next stops always go first): stop order, most-crowded first,
    // top to bottom, reversed, and a few fixed shuffles
    const lead = byOrder.filter((e) => (e.prio || 0) > 0), rest = byOrder.filter((e) => !((e.prio || 0) > 0));
    for (const e of active) {
      e.crowd = active.filter((o) => o !== e && Math.abs(o.cx - e.cx) < 140 && Math.abs(o.cy - e.cy) < 60).length;
    }
    const orders = [
      rest,
      rest.slice().sort((a, b) => b.crowd - a.crowd || a.order - b.order),
      rest.slice().sort((a, b) => a.cy - b.cy || a.cx - b.cx),           // top to bottom: callouts stack without crossing
      rest.slice().reverse(),
    ];
    const rnd = mulberry32(7);
    for (let i = 0; i < 5; i++) orders.push(shuffle(rest.slice(), rnd));
    const runs = orders.map((o) => lead.concat(o));

    const solve = () => {
      let best = null;
      for (const order of runs) {
        for (const trunc of [false, true]) {
          const run = placeAll(order, trunc, fixed, plates, W, H, compact);
          if (!best || run.score < best.score) best = run;
          if (best.score < 1) break;             // perfect: full names, no leaders, nothing left out
        }
        if (best.score < 1) break;
      }
      return best;
    };
    let best = solve();
    // labels left out or crowded? Try initials in the who chips ("A", "G"): shorter labels
    if (best.score >= 1000 && active.some((e) => e.who && e.wantLabel)) {
      const saved = entries.map((e) => [e.wF, e.wT]);
      S.el.classList.add("map--who-short");
      measureLabels(entries);
      const alt = solve();
      if (alt.score < best.score) best = alt;
      else {
        S.el.classList.remove("map--who-short");
        entries.forEach((e, i) => { [e.wF, e.wT] = saved[i]; });
      }
    }
    applyLayout(entries, best);
    if (DEBUG) {
      window.__mapLayout = {
        W, H, compact, zoom: map.getZoom(), score: best.score, runs: runs.length,
        items: entries.map((e) => {
          const c = best.result.get(e);
          return {
            name: e.name, num: e.num, cx: e.cx, cy: e.cy, prio: e.prio, other: e.other, wantLabel: e.wantLabel,
            displaced: e.displaced, dotOnly: e.dotOnly || !!(c && c.dot), cost: c && c.cost, label: c && c.label, plate: c && c.plate,
            leader: !!(c && c.leader), trunc: c && c.trunc, labelShown: !!(c && c.label),
          };
        }),
        obstacles: fixed.filter((o) => !o.owner).map((o) => o.r),
      };
    }
  }

  /** label widths: full (wF), truncated (wT), and short (wS, only a last resort for the opened / now-next label) */
  function measureLabels(entries) {
    for (const e of entries) e.label.classList.remove("is-trunc", "is-short");
    for (const e of entries) {
      e.wF = e.label.offsetWidth; e.lh = e.label.offsetHeight;
      e.pw = e.plate.offsetWidth; e.ph = e.plate.offsetHeight;
    }
    for (const e of entries) e.label.classList.add("is-trunc");
    for (const e of entries) e.wT = Math.min(e.label.offsetWidth, e.wF);
    for (const e of entries) e.label.classList.add("is-short");
    for (const e of entries) e.wS = Math.min(e.label.offsetWidth, e.wT);
    for (const e of entries) e.label.classList.remove("is-short");
  }

  /** on a narrow map the legend can run into the attribution or the Google Maps button: lift it above */
  function liftLegend() {
    const lg = S.legend, at = S.map && S.map.attributionControl && S.map.attributionControl.getContainer();
    if (!lg || !at) return;
    lg.style.marginBottom = "";
    if (lg.hidden || !lg.offsetWidth) return;
    let lift = 0;
    const b = lg.getBoundingClientRect();
    for (const [el, gapX] of [[at, 4], [S.gmaps, 6]]) {
      if (!el || el.hidden || !el.offsetWidth) continue;
      const a = el.getBoundingClientRect();
      if (b.right > a.left - gapX && b.left < a.right && b.bottom > a.top - 2 && b.top < a.bottom) lift = Math.max(lift, b.bottom - a.top + 4);
    }
    if (lift > 0) lg.style.marginBottom = Math.ceil(parseFloat(getComputedStyle(lg).marginBottom || "0") + lift) + "px";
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
  const CALLOUT_STEPS = [20, 32, 46, 62, 82, 106, 134];

  /** put a box of w x h next to anchor point (ax, ay), on the side facing away from the marker */
  function boxAt(ax, ay, cos, sin, w, hh) {
    if (cos > 0.4) return R(ax, ay - hh / 2, w, hh);
    if (cos < -0.4) return R(ax - w, ay - hh / 2, w, hh);
    return R(ax - w / 2, sin > 0 ? ay : ay - hh, w, hh);
  }

  /** angles with the roomier side of the map first (a marker near the right edge looks left first) */
  function sideFirst(list, cx, W) {
    if (cx > W * 0.4 && cx < W * 0.6) return list;
    const wantLeft = cx >= W * 0.6;
    const good = (a) => (Math.cos(a) < -0.01) === wantLeft || Math.abs(Math.cos(a)) < 0.01;
    return list.filter(good).concat(list.filter((a) => !good(a)));
  }

  /** label spots for a plate that stays on its point, best first */
  function labelCandidates(e, trunc, W) {
    const out = [];
    const widths = trunc || e.wF <= e.wT ? [e.wT] : [e.wF, e.wT];
    if ((e.prio || 0) > 0 && e.wS < e.wT) widths.push(e.wS);     // a must-show label: shorter still, last
    const { cx, cy, pw, ph, lh } = e;
    const g = LABEL_GAP;
    const angles = sideFirst(ANGLES, cx, W);
    // near: label touching the plate
    for (const w of widths) {
      const Rx = cx + pw / 2 + g, Lx = cx - pw / 2 - g - w;
      const By = cy + ph / 2 + g, Ay = cy - ph / 2 - g - lh;
      const my = cy - lh / 2, mx = cx - w / 2, s = Math.round(lh * 0.65);
      const t = w < e.wT ? "short" : w < e.wF;
      [
        [Rx, my], [Lx, my], [mx, By], [mx, Ay],
        [Rx, my - s], [Rx, my + s], [Lx, my - s], [Lx, my + s],
        [cx - pw / 2, By], [cx + pw / 2 - w, By], [cx - pw / 2, Ay], [cx + pw / 2 - w, Ay],
      ].forEach(([x, y]) => out.push({ label: R(x, y, w, lh), trunc: t }));
    }
    // far: label further out, joined by a leader (the opened and now/next labels may go further: they must show)
    for (const d of (e.prio || 0) > 0 ? [14, 30, 50, 76, 104, 134] : [14, 30, 50, 76]) {
      for (const w of widths) {
        for (const a of angles) {
          const cos = Math.cos(a), sin = Math.sin(a);
          const rr = (Math.abs(cos) > 0.4 ? pw / 2 : ph / 2) + g + d;
          const label = boxAt(cx + rr * cos, cy + rr * sin, cos, sin, w, lh);
          const end = clampTo(label, cx, cy);
          out.push({ label, trunc: w < e.wT ? "short" : w < e.wF, leader: { x1: cx, y1: cy, x2: end.x, y2: end.y }, len: d });
        }
      }
    }
    return out;
  }

  /** a crowded plate moved beside its point, joined by a leader from the dot: [plate|label] or the plate alone */
  function calloutCandidates(e, trunc, W, withLabel, maxDist) {
    const out = [];
    const widths = !withLabel ? [0] : trunc || e.wF <= e.wT ? [e.wT] : [e.wF, e.wT];
    const { cx, cy, pw, ph, lh } = e;
    const g = LABEL_GAP;
    const anglesFine = sideFirst(ANGLES_FINE, cx, W);
    for (const d of CALLOUT_STEPS) {
      if (d > maxDist) break;
      for (const w of widths) {
        for (const a of anglesFine) {
          const cos = Math.cos(a), sin = Math.sin(a);
          const tw = w ? pw + g + w : pw, th = w ? Math.max(ph, lh) : ph;
          const tag = boxAt(cx + d * cos, cy + d * sin, cos, sin, tw, th);
          const left = cos < -0.4;                      // tag on the left: plate on its right end
          const plate = R(left ? tag.x + tag.w - pw : tag.x, tag.y + (th - ph) / 2, pw, ph);
          const label = w ? R(left ? tag.x : tag.x + pw + g, tag.y + (th - lh) / 2, w, lh) : null;
          const end = clampTo(plate, cx, cy);
          out.push({ label, plate, trunc: !!w && w < e.wF, leader: { x1: cx, y1: cy, x2: end.x, y2: end.y }, len: d });
        }
      }
    }
    return out;
  }

  /** cost of a candidate: Infinity if it breaks a hard rule, else the soft penalties (0 = clean) */
  function candidateCost(e, c, fixed, placed, leaders, plates, W, H) {
    const rects = [];
    if (c.label) rects.push(c.label);
    if (c.plate) rects.push(c.plate);
    let soft = 0;
    for (const r of rects) {
      // hard: never over a map control, another plate or dot, another label or callout, or off the map
      for (const o of fixed) if (o.owner !== e && overlap(r, o.r, o.owner ? 1 : 3) > 0) return Infinity;
      for (const o of placed) if (overlap(r, o.r, 2) > 0) return Infinity;
      if (e.onScreen && outside(r, W, H, 3) > 0) return Infinity;
      for (const l of leaders) if (segHitsRect(l, r, 1)) soft += 80;
    }
    if (c.leader) {
      // inside a tight cluster the first few px of a leader always cross a neighbour's dot: ignore them
      const L0 = c.leader, len = Math.hypot(L0.x2 - L0.x1, L0.y2 - L0.y1) || 1, k = Math.min(16, len / 2) / len;
      const tail = { x1: L0.x1 + (L0.x2 - L0.x1) * k, y1: L0.y1 + (L0.y2 - L0.y1) * k, x2: L0.x2, y2: L0.y2 };
      for (const o of fixed) if (o.owner !== e && segHitsRect(tail, o.r, 1)) soft += 80;
      for (const o of placed) if (segHitsRect(c.leader, o.r, 1)) soft += 80;
      for (const l of leaders) if (segsCross(c.leader, l)) soft += 80;
    }
    // ambiguous: the label sits about as close to another plate as to its own
    if (c.label && !c.plate) {
      const own = c.leader ? 0 : LABEL_GAP;
      for (const o of plates) if (o.owner !== e && rectDist(c.label, o.r) < own + 7) soft += 40;
    }
    return soft;
  }

  function placeAll(order, trunc, fixed, plates, W, H, compact) {
    const placed = [];     // {r}: labels and moved plates
    const leaders = [];    // segments
    const result = new Map();
    let score = 0;
    const pick = (e, list) => {
      let best = null, bestCost = Infinity;
      for (const c of list) {
        const cost = candidateCost(e, c, fixed, placed, leaders, plates, W, H);
        if (cost === 0) { best = c; bestCost = 0; break; }      // first clean fit wins
        if (cost < bestCost) { best = c; bestCost = cost; }
      }
      if (best) best.cost = bestCost;
      return best;
    };

    for (const e of order) {
      let c = null, penalty = 0;
      if (!e.displaced) {
        if (e.wantLabel) {
          c = pick(e, labelCandidates(e, trunc, W));
          if (!c) penalty += 5000;                 // no free spot: the label is left out
        }
        if (!c) c = { cost: 0 };                   // plate on its point, no label
      } else {
        const reach = compact ? CALLOUT_MAX : CALLOUT_STEPS[CALLOUT_STEPS.length - 1];
        if (e.wantLabel) c = pick(e, calloutCandidates(e, trunc, W, true, reach));
        if (!c) {
          c = pick(e, calloutCandidates(e, trunc, W, false, reach));
          if (e.wantLabel) penalty += 5000;
        }
        if (!c) { c = { dot: true, cost: 0 }; penalty += 3000; }   // just the dot on its point
      }
      if (c.label) placed.push({ r: c.label });
      if (c.plate) placed.push({ r: c.plate });
      if (c.leader) leaders.push(c.leader);
      result.set(e, c);
      score += penalty + c.cost * 1000 + (c.trunc === "short" ? 60 : c.trunc ? 25 : 0) + (c.leader ? 15 + c.len * 0.5 : 0);
    }
    return { result, score };
  }

  function applyLayout(entries, run) {
    for (const e of entries) {
      e.root.classList.toggle("is-offscreen", !e.other && !e.onScreen);
      if (e.other || !e.onScreen) {        // plate (or dot) on its point, no label
        e.plate.style.transform = "";
        e.root.classList.toggle("is-dotonly", !!e.dotOnly);
        e.root.classList.remove("is-displaced");
        e.root.classList.add("is-placed", "no-label");
        e.leader.hidden = true;
        setZ(e);
        continue;
      }
      const c = run && run.result.get(e);
      if (!c) continue;
      const px = (v, o) => Math.round(v - o) + "px";
      e.root.classList.toggle("is-dotonly", !!c.dot);
      e.root.classList.toggle("is-displaced", !!c.plate);
      e.root.classList.toggle("no-label", !c.label);
      e.root.classList.add("is-placed");
      const plate = c.plate || plateRect(e);
      e.plate.style.transform = `translate(${px(plate.x, e.cx)}, ${px(plate.y, e.cy)})`;
      if (c.label) {
        e.label.style.transform = `translate(${px(c.label.x, e.cx)}, ${px(c.label.y, e.cy)})`;
        e.label.classList.toggle("is-trunc", !!c.trunc);
        e.label.classList.toggle("is-short", c.trunc === "short");
      }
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
    // where the sheet's panel will rest once it has slid up (its layout box ignores the slide transform)
    const panel = document.querySelector("#sheet-root .sheet-panel");
    if (panel && panel.offsetHeight && panel.offsetParent) {
      const restTop = panel.offsetParent.getBoundingClientRect().top + panel.offsetTop;
      if (restTop > 0 && restTop < vh) coverTop = restTop;
    }
    if (window.innerWidth >= 900) {
      // wide layouts may put the sheet beside the map: only count it if it overlaps horizontally
      const sheet = panel || document.querySelector("#sheet-root > *");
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
    const others = S.entries.filter((o) => o !== e && !o.other);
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
    markMoved();                         // you asked for this stop: the view stops following the plan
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
    markMoved();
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
