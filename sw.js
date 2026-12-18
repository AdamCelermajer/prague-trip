/*
  sw.js: offline support and speed on roaming data.

  Bump VERSION on every deploy, so phones fetch the new app shell.
  Bump RUNTIME only to throw away cached map tiles, photos and API answers
  (they survive normal deploys, so a data.js edit doesn't re-download the map).
*/
const VERSION = "2026-12-19.3";
const RUNTIME = "r1";

const PREFIX = "prague-trip-"; // the github.io origin is shared with other Pages sites: only touch our own caches
const CACHE = {
  shell: `${PREFIX}shell-${VERSION}`,
  cdn: `${PREFIX}cdn-${RUNTIME}`,
  tiles: `${PREFIX}tiles-${RUNTIME}`,
  photos: `${PREFIX}photos-${RUNTIME}`,
  api: `${PREFIX}api-${RUNTIME}`,
};
const MAX = { tiles: 800, photos: 250, api: 200 };

// App shell, relative to this file, so it works under /prague-trip/ on GitHub Pages.
const SHELL = [
  "./", "index.html", "data.js", "manifest.webmanifest",
  "css/base.css", "css/map.css", "css/now.css", "css/panels.css",
  "js/core.js", "js/icons.js", "js/shell.js", "js/map.js", "js/now.js",
  "js/timeline.js", "js/sheet.js", "js/lists.js", "js/app.js",
  "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png",
  "icons/apple-touch-icon.png", "icons/favicon.svg",
];
const CDN = [
  "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css",
  "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js",
];

/* ── install: precache, one URL at a time, ignoring misses ─────────── */
self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const add = (cache, url, init) => cache.add(new Request(url, init)).catch(() => {});
    const shell = await caches.open(CACHE.shell);
    await Promise.all(SHELL.map((u) => add(shell, u, { cache: "reload" })));
    // Also whatever icons the manifest lists (paths are relative to the manifest, which sits next to this file).
    try {
      const manifest = await shell.match("manifest.webmanifest");
      const icons = manifest ? (await manifest.json()).icons || [] : [];
      await Promise.all(icons.map((i) => add(shell, i.src, { cache: "reload" })));
    } catch (_) { /* no manifest yet */ }
    const cdn = await caches.open(CACHE.cdn);
    await Promise.all(CDN.map((u) => add(cdn, u, { mode: "cors", credentials: "omit" })));
    await self.skipWaiting();
  })());
});

/* ── activate: drop our old caches, take over open pages ──────────── */
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keep = new Set(Object.values(CACHE));
    for (const name of await caches.keys()) {
      if (name.startsWith(PREFIX) && !keep.has(name)) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

/* ── fetch: route by host ─────────────────────────────────────────── */
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || req.headers.has("range")) return;
  const url = new URL(req.url);
  if (url.protocol !== "https:" && url.protocol !== "http:") return; // chrome-extension: and friends
  const host = url.hostname;

  if (url.origin === self.location.origin) {
    // Key without the query string, so ?now= / ?theme= test URLs share one cached page.
    const key = url.origin + url.pathname;
    return event.respondWith(networkFirst(event, req, CACHE.shell, {
      timeout: 1500, key,
      fallback: req.mode === "navigate" ? "./" : null,
      // Revalidate with the server (cheap 304s) so data.js edits show up right away.
      fetcher: () => fetch(req.url, { cache: "no-cache", credentials: "same-origin" }),
    }));
  }
  if (host === "cdnjs.cloudflare.com" || host === "cdn.jsdelivr.net" || host === "fonts.googleapis.com" || host === "fonts.gstatic.com") {
    return event.respondWith(staleWhileRevalidate(event, req, CACHE.cdn));
  }
  // OpenFreeMap vector map: the style and tile index change when they publish new map data (the tile
  // folder name is versioned), so check those first; the tiles, fonts and sprites themselves never change.
  if (host === "tiles.openfreemap.org") {
    if (url.pathname.startsWith("/styles/") || /^\/planet\/?$/.test(url.pathname)) {
      return event.respondWith(networkFirst(event, req, CACHE.api, { timeout: 2500, max: MAX.api }));
    }
    return event.respondWith(cacheFirst(event, req, CACHE.tiles, MAX.tiles));
  }
  // Raster map tiles (the instant first paint and the fallback when the vector map can't run).
  if (/(^|\.)(tile\.openstreetmap\.(org|de|fr))$/.test(host)) {
    return event.respondWith(cacheFirst(event, req, CACHE.tiles, MAX.tiles));
  }
  if (host === "upload.wikimedia.org" || host === "thumb.wikimedia.org") {
    return event.respondWith(cacheFirst(event, req, CACHE.photos, MAX.photos));
  }
  if (isApi(url)) {
    return event.respondWith(networkFirst(event, req, CACHE.api, { timeout: 6000, max: MAX.api }));
  }
  // Anything else (Google Maps links, analytics, …): browser default.
});

function isApi(url) {
  const h = url.hostname;
  if (h === "commons.wikimedia.org" || h === "en.wikipedia.org") {
    return url.pathname === "/w/api.php" || url.pathname.startsWith("/api/rest_v1/");
  }
  return h === "routing.openstreetmap.de" || h === "api.open-meteo.com";
}

/* ── strategies ───────────────────────────────────────────────────── */

// <img>/<script>/<link> without a crossorigin attribute arrive as no-cors and would give an
// opaque (uncacheable) response. All the hosts above send CORS headers, so ask for a CORS
// response instead, and fall back to the original request if that fails.
function fetchCors(req) {
  if (req.mode !== "no-cors") return fetch(req);
  return fetch(req.url, { mode: "cors", credentials: "omit" }).catch(() => fetch(req));
}

async function put(cacheName, key, res, max) {
  if (!res || !res.ok) return; // only real 2xx answers; opaque responses are never ok
  try {
    const cache = await caches.open(cacheName);
    await cache.put(key, res);
    if (max) trim(cacheName, max);
  } catch (_) { /* quota or Vary trouble: just don't cache */ }
}

// Keep a cache under `max` entries by dropping the oldest (keys come back in insertion order).
const trimming = {};
function trim(cacheName, max) {
  if (trimming[cacheName]) return;
  trimming[cacheName] = caches.open(cacheName)
    .then(async (cache) => {
      const keys = await cache.keys();
      await Promise.all(keys.slice(0, Math.max(0, keys.length - max)).map((k) => cache.delete(k)));
    })
    .catch(() => {})
    .finally(() => { trimming[cacheName] = null; });
}

async function cacheFirst(event, req, cacheName, max) {
  const hit = await caches.match(req, { cacheName });
  if (hit) return hit;
  const res = await fetchCors(req);
  event.waitUntil(put(cacheName, req, res.clone(), max));
  return res;
}

function staleWhileRevalidate(event, req, cacheName) {
  const network = fetchCors(req).then((res) => {
    event.waitUntil(put(cacheName, req, res.clone()));
    return res;
  });
  event.waitUntil(network.catch(() => {}));
  return caches.match(req, { cacheName }).then((hit) => hit || network);
}

// Network first. After `timeout` ms, or on an error / non-2xx answer, a cached copy wins;
// the network request keeps going and refreshes the cache for next time.
async function networkFirst(event, req, cacheName, { timeout, max, key = req, fallback = null, fetcher = () => fetchCors(req) }) {
  const network = fetcher().then((res) => {
    event.waitUntil(put(cacheName, key, res.clone(), max));
    return res;
  });
  event.waitUntil(network.catch(() => {}));

  const timer = new Promise((resolve) => setTimeout(resolve, timeout, "timeout"));
  const first = await Promise.race([network.catch(() => null), timer]);
  if (first && first !== "timeout" && first.ok) return first;

  const hit = (await caches.match(key, { cacheName })) || (fallback && (await caches.match(fallback, { cacheName })));
  if (hit) return hit;
  return network; // nothing cached: wait for the network (or its error / non-2xx answer)
}
