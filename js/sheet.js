/*
  sheet.js: stop detail bottom sheet (Trip.Sheet) and the Commons photo strip (Trip.Photos). Owner: panels (B4).
  Opens on stop:open, closes via the close button, backdrop, Escape, swipe down or Android Back,
  then calls Trip.closeStop().
*/
(function () {
  "use strict";
  const Trip = window.Trip;
  const h = Trip.h;

  /* ═══════════════════════════ Photos ═══════════════════════════ */

  /*
    Where a stop's photos come from:
    - stop.files (home stops: stop.files, else TRIP.home.files) is a non-empty array of curated Commons files
      {title, thumb, page, credit, caption}: shown as they are, no API call;
    - stop.files is an empty array: there are no good photos of the place, so no search; show a small card
      with Google Images and Google Maps (visitor photos) instead;
    - stop.files is missing: the old Commons chain, category first, then the Wikipedia article's images,
      then Commons search last (least relevant, most often rate limited).
  */
  const COMMONS = "https://commons.wikimedia.org/w/api.php";
  const ENWIKI = "https://en.wikipedia.org/w/api.php";
  const CACHE = "photos2:"; // bumped when the chain changed, so results from the old order don't stick
  const TTL = 7 * 24 * 60 * 60 * 1000;
  const TIMEOUT = 7000;
  const RETRY_DELAY = 1500;
  const MAX = 5;
  const HOME_CAT = "Masná (Prague)";
  const HOSTS = ["wikimedia.org"];
  const WIDTH = "500"; // a standard Wikimedia thumbnail bucket (640 gets rounded up to 960)
  const IMG_PROPS = {
    prop: "imageinfo",
    iiprop: "url|mime|extmetadata",
    iiextmetadatafilter: "Artist|LicenseShortName",
    iiurlwidth: WIDTH,
  };
  const COMMONS_OPTS = { mime: /^image\/(jpeg|png|webp)$/ };
  const WIKI_OPTS = {
    mime: /^image\/(jpeg|png)$/,
    minWidth: 500,
    skip: /logo|icon|map|flag|coat|symbol|seal|signature|commons-|\.svg/i,
  };

  const inflight = new Map(); // stop id -> Promise

  function apiUrl(base, params) {
    const u = new URL(base);
    const all = Object.assign({ action: "query", format: "json", origin: "*" }, params);
    for (const k of Object.keys(all)) u.searchParams.set(k, all[k]);
    return u.href;
  }
  const searchUrl = (q) => apiUrl(COMMONS, Object.assign({
    generator: "search", gsrnamespace: "6", gsrsearch: "filetype:bitmap " + q, gsrlimit: "10",
  }, IMG_PROPS));
  const categoryUrl = (cat) => apiUrl(COMMONS, Object.assign({
    generator: "categorymembers", gcmtitle: "Category:" + cat, gcmtype: "file", gcmlimit: "15",
  }, IMG_PROPS));
  const wikiUrl = (title) => apiUrl(ENWIKI, {
    generator: "images", titles: title, gimlimit: "30", prop: "imageinfo",
    iiprop: "url|mime|size|extmetadata", iiextmetadatafilter: "Artist|LicenseShortName", iiurlwidth: WIDTH,
  });

  function failure(reason, retryable) {
    const err = new Error(reason);
    err.retryable = !!retryable;
    return err;
  }

  /** fetch JSON with a timeout; errors carry .retryable (busy, 429, 5xx, network, timeout) */
  async function getJson(url) {
    const ctrl = typeof AbortController === "function" ? new AbortController() : null;
    const timer = setTimeout(() => ctrl && ctrl.abort(), TIMEOUT);
    try {
      let res;
      try {
        res = await fetch(url, { signal: ctrl ? ctrl.signal : undefined, credentials: "omit" });
      } catch (_) {
        throw failure("network or timeout", true);
      }
      if (!res.ok) throw failure("HTTP " + res.status, res.status === 429 || res.status >= 500);
      let json;
      try {
        json = await res.json();
      } catch (_) {
        throw failure("bad JSON or timeout", true);
      }
      if (json && json.error) {
        const code = String(json.error.code || "error");
        throw failure(code, /too-busy|ratelimited|maxlag|internal_api_error/i.test(code));
      }
      return json;
    } finally {
      clearTimeout(timer);
    }
  }

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  /** one retry with backoff when the API is busy / rate limited (429, cirrussearch-too-busy) / offline */
  async function withRetry(fn) {
    try {
      return await fn();
    } catch (err) {
      if (!err.retryable) throw err;
      await sleep(RETRY_DELAY + Math.random() * 500);
      return fn();
    }
  }

  /** "File:Old_New_Synagogue Rear.jpg" -> "Old New Synagogue Rear" */
  function cleanTitle(t) {
    return String(t || "").replace(/^File:/i, "").replace(/\.[a-z0-9]{2,5}$/i, "").replace(/_/g, " ").trim();
  }

  /** cut text to n characters on a word boundary, with an ellipsis */
  function cap(s, n) {
    s = String(s || "").replace(/\s+/g, " ").trim();
    if (s.length <= n) return s;
    const cut = s.slice(0, n - 1);
    const sp = cut.lastIndexOf(" ");
    return (sp > n * 0.6 ? cut.slice(0, sp) : cut).replace(/[\s,;:./-]+$/, "") + "\u2026";
  }

  // licence requests some uploaders put in the Author field ("I would appreciate being notified if you use…")
  const BOILERPLATE = /(^|[.;,!]\s*|\s)(I would (?:appreciate|be grateful|like)|I'd appreciate|please\b|if you (?:use|would)|more of my|contact me|you can (?:contact|reach)|e-?mail me|see my|feel free)\b.*$/i;

  /** a Commons author / credit string -> short plain text ("" if nothing useful is left) */
  function cleanCredit(raw) {
    let s = /<|&[a-z#0-9]+;/i.test(String(raw || "")) ? Trip.stripHtml(raw) : String(raw || "");
    s = s.replace(/\s+/g, " ").trim();
    s = s.replace(BOILERPLATE, "").replace(/[\s,;:.(-]+$/, "").trim();
    if (/^(I|My)\b/.test(s)) s = ""; // a sentence, not a name
    return cap(s, 60);
  }

  /** "Author / CC BY-SA 4.0" from data.js: clean the author part, keep the licence */
  function cleanFileCredit(raw) {
    const text = /<|&[a-z#0-9]+;/i.test(String(raw || "")) ? Trip.stripHtml(raw) : String(raw || "");
    const parts = text.split(" / ");
    const licence = parts.length > 1 ? cap(parts.pop(), 24) : "";
    const author = cleanCredit(parts.join(" / "));
    return [author || (licence ? "Wikimedia Commons" : ""), licence].filter(Boolean).join(" / ");
  }

  function toItem(raw) {
    const thumb = Trip.safeUrl(raw && raw.thumb, HOSTS);
    const page = Trip.safeUrl(raw && raw.page, HOSTS);
    if (!thumb || !page) return null;
    return {
      thumb, page,
      title: cap(cleanTitle(raw.title), 120),
      caption: cap(raw.caption, 90),
      credit: cap(cleanFileCredit(raw.credit), 60),
    };
  }

  /** API response -> [{thumb, page, title, credit}] (validated, text only) */
  function parse(json, opts) {
    const pages = Object.values((json && json.query && json.query.pages) || {});
    pages.sort((a, b) => (a.index == null ? 1e9 : a.index) - (b.index == null ? 1e9 : b.index));
    const out = [];
    for (const p of pages) {
      const ii = p && Array.isArray(p.imageinfo) && p.imageinfo[0];
      if (!ii || !opts.mime.test(String(ii.mime || ""))) continue;
      const title = String(p.title || "");
      if (opts.skip && opts.skip.test(title)) continue;
      if (opts.minWidth && !(Number(ii.width) >= opts.minWidth)) continue;
      const meta = ii.extmetadata || {};
      const artist = cleanCredit(meta.Artist && meta.Artist.value);
      const licence = Trip.stripHtml(meta.LicenseShortName && meta.LicenseShortName.value).slice(0, 24);
      const item = toItem({
        thumb: ii.thumburl,
        page: ii.descriptionurl,
        title,
        credit: [artist, licence].filter(Boolean).join(" / "),
      });
      if (item) out.push(item);
    }
    return out;
  }

  async function fetchPhotos(stop) {
    const found = [];
    const seen = new Set();
    const add = (items) => {
      for (const it of items) {
        if (found.length >= MAX) break;
        if (seen.has(it.page) || seen.has(it.thumb)) continue;
        seen.add(it.page);
        seen.add(it.thumb);
        found.push(it);
      }
    };
    let failed = 0, tried = 0;
    const step = async (url, opts) => {
      tried++;
      try {
        add(parse(await withRetry(() => getJson(url)), opts));
      } catch (_) {
        failed++;
      }
    };

    // (1) Commons category (home stops use the street's category): exact place, rarely rate limited
    const cat = stop.cat || (stop.home ? HOME_CAT : null);
    if (cat) await step(categoryUrl(cat), COMMONS_OPTS);
    // (2) images used on the English Wikipedia article
    if (found.length < 3 && stop.wiki) await step(wikiUrl(stop.wiki), WIKI_OPTS);
    // (3) Commons full-text search, last: least relevant and the most rate limited
    if (found.length < 3 && stop.photos) await step(searchUrl(stop.photos), COMMONS_OPTS);

    if (!found.length && tried && failed === tried) throw failure("all sources failed", true);
    return found;
  }

  /** the curated files for a stop: an array (maybe empty) or null when the stop has none set */
  function curated(stop) {
    if (Array.isArray(stop.files)) return stop.files;
    if (stop.home && Trip.home && Array.isArray(Trip.home.files)) return Trip.home.files;
    return null;
  }

  const Photos = (Trip.Photos = {
    /** Promise<Array<{thumb, page, title, caption, credit}>>; never rejects (resolves [] on failure) */
    load(stop, opts) {
      if (!stop || !stop.id) return Promise.resolve([]);
      const files = curated(stop);
      if (files) return Promise.resolve(files.map(toItem).filter(Boolean).slice(0, MAX));
      const key = CACHE + stop.id;
      const cached = !(opts && opts.fresh) && Trip.store.get(key, null);
      if (cached && Array.isArray(cached.items) && Date.now() - (cached.ts || 0) < TTL) {
        const items = cached.items.map(toItem).filter(Boolean).slice(0, MAX);
        if (items.length) return Promise.resolve(items);
      }
      if (inflight.has(stop.id)) return inflight.get(stop.id);
      if (typeof navigator !== "undefined" && navigator.onLine === false) return Promise.resolve([]);
      const p = fetchPhotos(stop)
        .then((items) => {
          if (items.length) Trip.store.set(key, { ts: Date.now(), items });
          return items;
        })
        .catch(() => [])
        .finally(() => inflight.delete(stop.id));
      inflight.set(stop.id, p);
      return p;
    },

    /** the photo strip element for a stop; fills itself when the photos arrive */
    strip(stop) {
      const wrap = h("div", { class: "sheet-photos" });
      const files = curated(stop);

      const actions = (retry) => h("div", { class: "sheet-photos-acts" },
        retry && h("button", { class: "btn btn--secondary sheet-photos-btn", type: "button", onclick: () => fill(true) },
          glyph("refresh"), h("span", null, "Retry")),
        extLink("btn btn--secondary sheet-photos-btn", Trip.links.images(stop), "images", "Google Images"),
        !retry && extLink("btn btn--secondary sheet-photos-btn", Trip.links.maps(stop), "map", "Google Maps"));

      // no good photos of this place on Commons: say so, point to Google
      if (files && !files.length) {
        wrap.classList.add("is-none");
        wrap.append(h("div", { class: "sheet-photos-none" },
          h("p", { class: "sheet-photos-msg" },
            h("span", { class: "sheet-photos-fail-icon", html: Trip.icon("photo") }),
            h("span", null, "No good photos of this place yet. Google Maps has visitors' photos.")),
          actions(false)));
        return wrap;
      }

      const fail = () => {
        wrap.classList.add("is-none");
        wrap.replaceChildren(h("div", { class: "sheet-photos-fail" },
          h("p", { class: "sheet-photos-msg" },
            h("span", { class: "sheet-photos-fail-icon", html: Trip.icon("photo") }),
            h("span", null, navigator.onLine === false ? "You're offline, so photos can't load." : "Photos didn't load.")),
          actions(true)));
      };

      function fill(fresh) {
        wrap.classList.remove("is-none");
        const list = h("ul", { class: "sheet-strip", "aria-label": `Photos of ${stop.name}`, "aria-busy": "true" });
        for (let i = 0; i < 3; i++) {
          list.append(h("li", { class: "sheet-shot is-loading", "aria-hidden": "true" },
            h("span", { class: "sheet-shot-frame" }), h("span", { class: "sheet-shot-credit" }, "\u00a0")));
        }
        wrap.replaceChildren(list);
        Photos.load(stop, { fresh }).then((items) => {
          if (!list.isConnected && wrap.isConnected) return;
          list.removeAttribute("aria-busy");
          if (!items.length) return fail();
          list.replaceChildren(...items.map((it) => {
            const img = h("img", {
              class: "sheet-shot-img", src: it.thumb, alt: it.caption || it.title || stop.name,
              loading: "lazy", decoding: "async", width: "220", height: "140", referrerpolicy: "no-referrer",
            });
            const li = h("li", { class: "sheet-shot" },
              h("a", { class: "sheet-shot-link", href: it.page, target: "_blank", rel: "noopener" }, img),
              it.caption && h("span", { class: "sheet-shot-cap" }, it.caption),
              h("span", { class: "sheet-shot-credit", title: it.credit || null }, it.credit || "Wikimedia Commons"));
            img.addEventListener("error", () => {
              li.remove();
              if (!list.children.length) fail();
            });
            return li;
          }));
        }).catch(fail);
      }

      fill(false);
      return wrap;
    },
  });

  /* ═══════════════════════════ Sheet ═══════════════════════════ */

  const MODE = { walk: "Walk", tram: "Tram", taxi: "Taxi" };
  const SWIPE_CLOSE = 80;
  const reduceMotion = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let wrap = null;     // .sheet (fixed overlay)
  let panel = null;    // role=dialog
  let openId = null;
  let isOpen = false;
  let pushed = false;  // we added a history entry for Android Back
  let skipPop = false; // ignore the popstate caused by our own history.back()
  let opener = null;   // element to give focus back to
  let openerId = null; // timeline row id, in case the opener was re-rendered
  let hideTimer = null;

  /* the page behind the sheet: inert while it's open, so screen readers and Tab stay in the dialog */
  const BACKGROUND = ["app-header", "views", "bottom-nav"];
  function setBackgroundInert(on) {
    for (const id of BACKGROUND) {
      const el = document.getElementById(id);
      if (!el) continue;
      if (on) {
        el.inert = true;
        el.setAttribute("inert", "");
        el.setAttribute("aria-hidden", "true");
      } else {
        el.inert = false;
        el.removeAttribute("inert");
        el.removeAttribute("aria-hidden");
      }
    }
  }

  function glyph(name, fallback) {
    const svg = Trip.icon(name);
    return svg ? h("span", { class: "sheet-glyph", html: svg }) : (fallback ? h("span", { class: "sheet-glyph" }, fallback) : null);
  }

  /* ── money, dates, who (same rules as the Buy and Budget tabs) ── */

  const NBSP = "\u00a0";
  /** 1240 -> "1 240 CZK" (no-break spaces) */
  function czk(n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP) + NBSP + "CZK";
  }
  /** "≈ 1 240 CZK" / "Free" / null when the price is unknown */
  function amount(n, estimate) {
    if (n == null) return null;
    if (n === 0) return h("span", { class: "price" }, "Free");
    return h("span", { class: "price" },
      estimate && h("span", { class: "est", title: "Estimate", "aria-hidden": "true" }, "\u2248"),
      estimate && h("span", { class: "sr-only" }, "about "),
      czk(n));
  }
  function perText(b) {
    if (typeof b.total === "number" || typeof b.czk !== "number" || b.czk === 0) return null;
    if (b.per === "group") return "for both";
    const n = b.people == null ? 2 : b.people;
    return n === 1 ? "one person" : `${czk(b.czk)} each`;
  }
  const shortDateFmt = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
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
  function bookingOf(stop) {
    if (!stop || !stop.booking) return null;
    return (Trip.data.bookings || []).find((b) => b && b.id === stop.booking) || null;
  }
  function buyItemsOf(stop) {
    return (Trip.data.buy || []).filter((b) => b && b.stop === stop.id);
  }
  const domId = (prefix, id) => prefix + String(id).replace(/[^\w-]/g, "_");

  /** the stop before this one on the same person's path (skips the other person's branch) */
  function prevStopOf(stop, day) {
    const key = (s) => (s && s.who ? String(s.who).toLowerCase() : "");
    const i = day.stops.indexOf(stop);
    const w = key(stop);
    for (let j = i - 1; j >= 0; j--) {
      const p = day.stops[j];
      const pw = key(p);
      if (pw && w && pw !== w) continue;
      if (pw && !w && !Trip.forMe(p)) continue;
      return p;
    }
    return null;
  }

  function legLine(stop, day) {
    if (stop.getThere) return stop.getThere;
    const label = MODE[stop.mode] || "Walk";
    const prevStop = prevStopOf(stop, day);
    const from = !prevStop || prevStop.home ? "the apartment" : prevStop.name;
    if (stop.home && (!prevStop || prevStop.home)) return `${label} to the apartment`;
    if (stop.mode && stop.mode !== "walk") return `${label} from ${from}`;
    const a = prevStop ? Trip.point(prevStop) : Trip.point({ home: true });
    const b = Trip.point(stop);
    if (a && b && isFinite(a.lat) && isFinite(b.lat)) {
      const m = Trip.geo.distance(a, b);
      if (m >= 40) return `${label} from ${from}, about ${Trip.fmt.minutes(Trip.geo.walkMinutes(m))}`;
    }
    return `${label} from ${from}`;
  }

  function extLink(cls, href, icon, text) {
    return h("a", { class: cls, href, target: "_blank", rel: "noopener" }, glyph(icon), h("span", null, text));
  }

  function doneButton(stop) {
    const done = Trip.store.isDone(stop.id);
    return h("button", {
      class: "btn sheet-done" + (done ? " is-done" : ""), type: "button", "aria-pressed": done ? "true" : "false",
      onclick: () => Trip.store.setDone(stop.id, !Trip.store.isDone(stop.id)),
    }, h("span", { class: "sheet-ring", "aria-hidden": "true" }), h("span", null, "Done"));
  }

  function section(title, iconName, extraClass, ...content) {
    return h("section", { class: "sheet-sec" + (extraClass ? " " + extraClass : "") },
      h("h3", { class: "sheet-h3" }, glyph(iconName), h("span", null, title)), ...content);
  }

  /* ── booking block (synced with the Book tab) ────────────── */

  function bookingBlock(b, stop) {
    const booked = Trip.store.isBooked(b.id);
    const time = b.time || (stop.flight ? Trip.stopTimeLabel(stop) : null);
    const when = [shortDate(b.date), time].filter(Boolean).join(", ");
    const url = b.url ? Trip.safeUrl(b.url) : null;
    const tel = telHref(b.phone);
    const mail = /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(b.email || "") ? "mailto:" + b.email : null;
    return section(booked ? "Booked" : "Not booked yet", booked ? "check-circle" : "book",
      "sheet-sec--book" + (booked ? " is-booked" : ""),
      h("p", { class: "sheet-book-title" }, b.title),
      when && h("p", { class: "sheet-book-when" }, when),
      b.note && h("p", { class: "sheet-book-note" }, b.note),
      (url || tel || mail) && h("div", { class: "sheet-book-links" },
        url && extLink("btn btn--secondary sheet-book-link", url, "external", "Open booking page"),
        tel && h("a", { class: "btn btn--secondary sheet-book-link", href: tel }, glyph("phone"), h("span", null, `Call ${b.phone}`)),
        mail && h("a", { class: "btn btn--secondary sheet-book-link", href: mail }, glyph("mail"), h("span", null, "Email"))),
      h("button", {
        class: "btn sheet-book-toggle", type: "button", "aria-pressed": booked ? "true" : "false", "data-book": b.id,
        onclick: () => Trip.store.setBooked(b.id, !Trip.store.isBooked(b.id)),
      }, h("span", { class: "sheet-ring", "aria-hidden": "true" }), h("span", null, booked ? "Booked" : "Mark as booked"))
    );
  }

  /* ── things to pay for here (synced with the Buy tab) ────── */

  function buyRow(b) {
    const id = domId("sheet-buy-", b.id);
    const total = Trip.budget.itemTotal(b);
    const free = total === 0; // nothing to buy: no checkbox
    const bought = !free && Trip.store.isBought(b.id);
    const per = perText(b);
    return h("li", { class: "list-buy sheet-buy" + (bought ? " is-bought" : "") + (free ? " is-free" : "") },
      free ? h("span", { class: "list-buy-box list-buy-box--free", "aria-hidden": "true" }, glyph("check"))
        : [h("input", {
          class: "list-check-input", type: "checkbox", id, "data-buy": b.id, checked: bought,
          onchange: (e) => Trip.store.setBought(b.id, e.target.checked),
        }),
        h("label", { class: "list-buy-box", for: id },
          h("span", { class: "list-box", "aria-hidden": "true" }),
          h("span", { class: "sr-only" }, `Bought: ${b.title}`))],
      h("div", { class: "list-buy-text" },
        h("span", { class: "list-buy-name" }, b.title),
        b.price && h("span", { class: "list-buy-price price" }, b.price),
        b.note && h("span", { class: "list-buy-note" }, b.note)),
      h("div", { class: "list-buy-amount" },
        total == null
          ? h("span", { class: "list-buy-unknown" }, "Not priced")
          : h("span", { class: "list-buy-total" }, amount(total, b.estimate)),
        per && h("span", { class: "list-buy-per price" }, per)));
  }

  function buyBlock(items) {
    return section("Tickets & costs", "ticket", "sheet-sec--buy",
      h("ul", { class: "list-buys sheet-buys" }, items.map(buyRow)));
  }

  /* ── the sheet ───────────────────────────────────────────── */

  function content(stop, day) {
    const num = String(Trip.stopNumber(stop));
    const homeSvg = Trip.icon("home");
    const plate = stop.home
      ? h("span", { class: "plate-num plate-num--home sheet-plate" },
          homeSvg ? [h("span", { class: "sheet-plate-icon", html: homeSvg }), h("span", { class: "sr-only" }, num)] : num)
      : h("span", { class: "plate-num sheet-plate" }, num);

    const address = stop.home
      ? `${Trip.home.name}, ${Trip.home.address}`
      : stop.address;

    const head = h("div", { class: "sheet-grab" },
      h("span", { class: "sheet-handle", "aria-hidden": "true" }),
      h("div", { class: "sheet-head" },
        h("div", { class: "sheet-meta" },
          plate,
          h("span", { class: "sheet-time" }, Trip.stopTimeLabel(stop)),
          stop.who && whoChip(stop.who),
          stop.optional && h("span", { class: "tag" }, "Optional")),
        h("button", { class: "sheet-close", type: "button", "aria-label": "Close", onclick: () => close() },
          glyph("close", "\u00d7"))
      )
    );

    const todo = Array.isArray(stop.todo) ? stop.todo.filter(Boolean) : [];
    const info = Array.isArray(stop.info) ? stop.info.filter(Boolean) : (stop.info ? [stop.info] : []);
    const booking = bookingOf(stop);
    const buys = buyItemsOf(stop);

    const body = h("div", { class: "sheet-body" },
      h("h2", { class: "sheet-title", id: "sheet-title", tabindex: "-1" }, stop.name),
      h("ul", { class: "sheet-facts" },
        address && h("li", { class: "sheet-fact" }, glyph(stop.home ? "home" : Trip.icon("pin") ? "pin" : "location"), h("span", null, address)),
        h("li", { class: "sheet-fact" }, glyph(MODE[stop.mode] ? stop.mode : "walk"), h("span", null, legLine(stop, day))),
        stop.hours && h("li", { class: "sheet-fact" }, glyph("clock"), h("span", null, stop.hours)),
        stop.price && h("li", { class: "sheet-fact" }, glyph("ticket"), h("span", { class: "price" }, stop.price))
      ),
      Photos.strip(stop),
      booking ? bookingBlock(booking, stop) : null,
      todo.length ? section("Things to do", "list", null,
        h("ul", { class: "sheet-todo" }, todo.map((t) => h("li", null, t)))) : null,
      stop.vegan ? section("For Gal", "leaf", "sheet-sec--vegan",
        h("p", { class: "sheet-vegan" }, stop.vegan)) : null,
      buys.length ? buyBlock(buys) : null,
      info.length ? section("Good to know", "info", null,
        h("ul", { class: "sheet-info" }, info.map((t) => h("li", null, t)))) : null,
      h("div", { class: "sheet-links" },
        extLink("btn btn--secondary sheet-link", Trip.links.maps(stop), "map", "Open in Google Maps"),
        extLink("btn btn--secondary sheet-link", Trip.links.images(stop), "images", "More photos"))
    );

    const foot = h("div", { class: "sheet-foot" },
      extLink("btn btn--primary sheet-nav", Trip.links.navigate(stop), "navigate", "Navigate"),
      doneButton(stop));

    return [head, body, foot];
  }

  /* ── focus trap, keys, swipe ─────────────────────────────── */

  function focusables() {
    return Array.from(panel.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'))
      .filter((el) => el.offsetParent !== null || el === document.activeElement);
  }

  function onKey(e) {
    if (!isOpen) return;
    if (e.key === "Escape") {
      e.preventDefault();
      close();
      return;
    }
    if (e.key !== "Tab") return;
    const list = focusables();
    if (!list.length) return;
    const first = list[0], last = list[list.length - 1];
    const a = document.activeElement;
    if (!panel.contains(a)) {
      e.preventDefault();
      (e.shiftKey ? last : first).focus();
    } else if (e.shiftKey && a === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && a === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function bindSwipe(grab) {
    let startY = null, dy = 0, pid = null;
    grab.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || e.target.closest("button, a")) return;
      startY = e.clientY;
      dy = 0;
      pid = e.pointerId;
      try { grab.setPointerCapture(pid); } catch (_) { /* ignore */ }
      panel.classList.add("is-dragging");
    });
    grab.addEventListener("pointermove", (e) => {
      if (startY == null || e.pointerId !== pid) return;
      dy = Math.max(0, e.clientY - startY);
      panel.style.transform = dy ? `translateY(${dy}px)` : "";
    });
    const end = (e) => {
      if (startY == null || (e && e.pointerId !== pid)) return;
      startY = null;
      panel.classList.remove("is-dragging");
      if (dy > SWIPE_CLOSE) {
        close();
      } else {
        panel.style.transform = "";
      }
      dy = 0;
    };
    grab.addEventListener("pointerup", end);
    grab.addEventListener("pointercancel", end);
  }

  /* ── open / close ────────────────────────────────────────── */

  function render(id) {
    const found = Trip.getStop(id);
    if (!found) return false;
    openId = id;
    panel.style.transform = "";
    panel.replaceChildren(...content(found.stop, found.day));
    bindSwipe(panel.querySelector(".sheet-grab"));
    const body = panel.querySelector(".sheet-body");
    if (body) {
      const mark = () => panel.classList.toggle("is-scrolled", body.scrollTop > 2);
      body.addEventListener("scroll", mark, { passive: true });
      panel.classList.remove("is-scrolled");
    }
    return true;
  }

  function open(id) {
    if (!wrap) return;
    const wasOpen = isOpen;
    if (!wasOpen) {
      const a = document.activeElement;
      opener = a && a !== document.body && !wrap.contains(a) ? a : null;
      openerId = opener && opener.classList && opener.classList.contains("tl-open") ? opener.dataset.id : null;
    }
    if (!render(id)) return;
    clearTimeout(hideTimer);
    isOpen = true;
    if (!wasOpen) {
      wrap.hidden = false;
      setBackgroundInert(true);
      document.documentElement.classList.add("sheet-lock");
      document.body.classList.add("sheet-lock");
      document.addEventListener("keydown", onKey, true);
      void panel.offsetHeight; // start the slide-up from the off-screen position
      wrap.classList.add("is-open");
      if (!pushed) {
        try {
          history.pushState({ tripSheet: true }, "");
          pushed = true;
        } catch (_) { /* sandboxed: Back just won't close the sheet */ }
      }
    }
    const title = panel.querySelector(".sheet-title");
    if (title) title.focus({ preventScroll: true });
    const body = panel.querySelector(".sheet-body");
    if (body) body.scrollTop = 0;
  }

  /** close the sheet; fromHistory = triggered by Back (popstate) */
  function close(fromHistory) {
    if (!isOpen) return;
    isOpen = false;
    openId = null;
    panel.classList.remove("is-dragging");
    panel.style.transform = ""; // slide out from wherever a swipe left it
    wrap.classList.remove("is-open");
    document.documentElement.classList.remove("sheet-lock");
    document.body.classList.remove("sheet-lock");
    document.removeEventListener("keydown", onKey, true);
    setBackgroundInert(false); // before focus goes back to the opener
    clearTimeout(hideTimer);
    const hide = () => {
      if (isOpen) return;
      wrap.hidden = true;
      panel.replaceChildren();
      panel.style.transform = "";
    };
    if (reduceMotion()) hide();
    else hideTimer = setTimeout(hide, 280);

    if (pushed && !fromHistory) {
      pushed = false;
      skipPop = true;
      try { history.back(); } catch (_) { skipPop = false; }
    } else if (fromHistory) {
      pushed = false;
    }

    let target = opener && opener.isConnected ? opener : null;
    if (!target && openerId) {
      target = document.querySelector(`.tl-open[data-id="${CSS.escape(openerId)}"]`);
    }
    opener = null;
    openerId = null;
    if (target && typeof target.focus === "function") target.focus({ preventScroll: true });

    Trip.closeStop();
  }

  function onPop() {
    if (skipPop) {
      skipPop = false;
      return;
    }
    if (isOpen) close(true);
  }

  function onDone(d) {
    if (!isOpen || !d || d.id !== openId) return;
    const btn = panel.querySelector(".sheet-done");
    if (!btn) return;
    btn.setAttribute("aria-pressed", d.done ? "true" : "false");
    btn.classList.toggle("is-done", !!d.done);
    btn.classList.add("is-ticked");
    setTimeout(() => btn.classList.remove("is-ticked"), 400);
  }

  /** the Book tab (or this sheet) ticked a booking: redraw the block, keep focus on its toggle */
  function onBooking(d) {
    if (!isOpen || !d) return;
    const found = Trip.getStop(openId);
    const b = found && bookingOf(found.stop);
    const old = panel.querySelector(".sheet-sec--book");
    if (!b || !old || (d.id && d.id !== b.id)) return;
    const hadFocus = old.contains(document.activeElement);
    const fresh = bookingBlock(b, found.stop);
    old.replaceWith(fresh);
    const btn = fresh.querySelector(".sheet-book-toggle");
    if (btn) {
      if (hadFocus) btn.focus({ preventScroll: true });
      btn.classList.add("is-ticked");
      setTimeout(() => btn.classList.remove("is-ticked"), 400);
    }
  }

  function onBought(d) {
    if (!isOpen) return;
    panel.querySelectorAll(".sheet-buy .list-check-input").forEach((input) => {
      if (d && d.id && input.dataset.buy !== d.id) return;
      const bought = Trip.store.isBought(input.dataset.buy);
      input.checked = bought;
      input.closest(".sheet-buy").classList.toggle("is-bought", bought);
    });
  }

  Trip.Sheet = {
    init() {
      const root = document.getElementById("sheet-root");
      if (!root) return;
      panel = h("div", { class: "sheet-panel", role: "dialog", "aria-modal": "true", "aria-labelledby": "sheet-title" });
      wrap = h("div", { class: "sheet", hidden: true },
        h("div", { class: "sheet-backdrop", onclick: () => close() }),
        panel);
      root.replaceChildren(wrap);

      Trip.on("stop:open", (d) => d && d.id && open(d.id));
      Trip.on("stop:close", () => { if (isOpen) close(); });
      Trip.on("done:change", onDone);
      Trip.on("booking:change", onBooking);
      Trip.on("buy:change", onBought);
      Trip.on("flight:change", () => onBooking({}));
      window.addEventListener("popstate", onPop);
    },
  };
})();
