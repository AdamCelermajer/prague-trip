/*
  shell.js: header (title, weather, theme), day tabs, day header, bottom nav. Owner: design (A1).
  Renders into #app-header, #day-tabs, #day-header, #bottom-nav. Talks to others only via Trip events.
*/
(function () {
  "use strict";
  const Trip = window.Trip;

  const WEATHER_URL =
    "https://api.open-meteo.com/v1/forecast?latitude=50.0875&longitude=14.4213" +
    "&current=temperature_2m,apparent_temperature,weather_code,is_day&daily=sunset" +
    "&timezone=Europe%2FPrague&forecast_days=7";
  const WEATHER_KEY = "shell:weather";     // {ts, temp, feels, code, isDay}
  const SUNSET_KEY = "shell:sunsets";      // {"YYYY-MM-DD": "HH:MM"}, trip days only
  const WEATHER_TTL = 30 * 60 * 1000;
  const RETRY_AFTER = 5 * 60 * 1000;

  const THEMES = ["auto", "light", "dark"];
  const THEME_ICON = { auto: "auto", light: "sun", dark: "moon" };
  const THEME_NAME = { auto: "automatic", light: "light", dark: "dark" };
  const THEME_COLOR = { light: "#f2f4f8", dark: "#0c1326" };   // match --bg

  const VIEWS = [
    { view: "plan", label: "Plan", icon: "plan" },
    { view: "book", label: "Book", icon: "book" },
    { view: "buy", label: "Buy", icon: "buy" },
    { view: "budget", label: "Budget", icon: "budget" },
    { view: "tips", label: "Tips", icon: "tips" },
  ];
  const BADGE_VIEW = "book";            // the badge counts bookings not ticked yet

  const els = { tabs: [], navItems: [] };
  let themeOverride = null;     // ?theme=… (testing): applied but never saved
  let today = null;
  let lastWeatherTry = 0;
  let weatherInflight = false;

  const h = (...args) => Trip.h(...args);
  const reducedMotion = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const safely = (label, fn) => {
    try { return fn(); } catch (err) { console.error(`[Shell] ${label}`, err); }
  };

  /* ── theme ──────────────────────────────────────────────────── */
  function currentTheme() {
    const t = themeOverride || Trip.store.theme();
    return THEMES.includes(t) ? t : "auto";
  }

  function applyTheme(theme) {
    const root = document.documentElement;
    if (theme === "light" || theme === "dark") root.setAttribute("data-theme", theme);
    else root.removeAttribute("data-theme");

    // Status-bar colour: both metas follow a forced theme; restore the media pair for auto.
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
      if (m.dataset.auto == null) m.dataset.auto = m.getAttribute("content") || "";
      m.setAttribute("content", THEME_COLOR[theme] || m.dataset.auto);
    });
    renderThemeButton(theme);
  }

  function nextTheme(theme) {
    return THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length];
  }

  function renderThemeButton(theme) {
    const btn = els.theme;
    if (!btn) return;
    const next = nextTheme(theme);
    const now = theme === "auto" ? "automatic (follows your phone)" : THEME_NAME[theme];
    const label = `Theme: ${now}. Switch to ${THEME_NAME[next]}.`;
    btn.innerHTML = Trip.icon(THEME_ICON[theme]) || "<span aria-hidden=\"true\">Aa</span>";
    btn.setAttribute("aria-label", label);
    btn.title = label;
  }

  function cycleTheme() {
    const next = nextTheme(currentTheme());
    themeOverride = null;
    Trip.store.setTheme(next);   // emits theme:change, which applies it
    Trip.toast(next === "auto" ? "Theme follows your phone" : `${next === "light" ? "Light" : "Dark"} theme on`);
  }

  /* ── header ─────────────────────────────────────────────────── */
  function dateRange(a, b) {
    const d = (s) => { const [y, m, dd] = s.split("-").map(Number); return new Date(Date.UTC(y, m - 1, dd)); };
    const dm = (s) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(d(s));
    if (!a) return "";
    if (!b || a === b) return dm(a);
    if (a.slice(0, 7) === b.slice(0, 7)) return `${d(a).getUTCDate()}–${dm(b)}`;
    return `${dm(a)} – ${dm(b)}`;
  }

  function renderHeader() {
    const root = document.getElementById("app-header");
    if (!root) return;
    const dates = Trip.days.map((d) => d.date);
    els.weather = h("p", { class: "shell-weather", hidden: true });
    els.theme = h("button", { type: "button", class: "shell-iconbtn", onclick: cycleTheme });
    root.textContent = "";
    root.append(
      h("div", { class: "shell-header" },
        h("h1", { class: "shell-brand" },
          h("img", { class: "shell-brand__mark", src: "icons/favicon.svg", alt: "", width: 34, height: 34 }),
          h("span", { class: "shell-brand__text" },
            h("span", { class: "shell-brand__city" }, (Trip.data && Trip.data.title) || "Prague"),
            " ",
            h("span", { class: "shell-brand__dates" }, dateRange(dates[0], dates[dates.length - 1]))
          )
        ),
        els.weather,
        els.theme
      )
    );
  }

  /* ── weather + sunset (Open-Meteo, cached in Trip.store) ─────── */
  function fmtTemp(x) {
    const n = Math.round(x);
    return (n < 0 ? "\u2212" + Math.abs(n) : String(n)) + "°";
  }

  function describe(code, isDay) {
    const night = isDay === 0;
    if (code === 0) return { icon: night ? "moon" : "sun", text: "Clear" };
    if (code === 1 || code === 2) return { icon: night ? "cloud-moon" : "cloud-sun", text: code === 1 ? "Mostly clear" : "Partly cloudy" };
    if (code === 3) return { icon: "cloud", text: "Cloudy" };
    if (code === 45 || code === 48) return { icon: "fog", text: "Fog" };
    if (code >= 51 && code <= 57) return { icon: "rain", text: "Drizzle" };
    if (code >= 61 && code <= 67) return { icon: "rain", text: code >= 66 ? "Freezing rain" : "Rain" };
    if (code >= 71 && code <= 77) return { icon: "snow", text: "Snow" };
    if (code >= 80 && code <= 82) return { icon: "rain", text: "Rain showers" };
    if (code === 85 || code === 86) return { icon: "snow", text: "Snow showers" };
    if (code >= 95) return { icon: "storm", text: "Thunderstorm" };
    return { icon: "cloud", text: "" };
  }

  function showWeather(w) {
    const el = els.weather;
    if (!el) return;
    if (!w || typeof w.temp !== "number") { el.hidden = true; return; }
    const { icon, text } = describe(w.code, w.isDay);
    const hasFeels = typeof w.feels === "number";
    const spoken =
      `Now in Prague: ${Math.round(w.temp)} °C` +
      (hasFeels ? `, feels like ${Math.round(w.feels)} °C` : "") +
      (text ? `, ${text.toLowerCase()}` : "");
    el.textContent = "";
    el.append(h("span", { class: "sr-only" }, spoken));
    el.insertAdjacentHTML("beforeend", Trip.icon(icon));   // trusted markup from icons.js
    el.append(
      h("span", { class: "shell-weather__temp", "aria-hidden": "true" }, fmtTemp(w.temp)),
      hasFeels ? h("span", { class: "shell-weather__feels", "aria-hidden": "true" }, `feels ${fmtTemp(w.feels)}`) : null
    );
    el.title = text ? `${text} in Prague` : "Weather in Prague";
    el.hidden = false;
  }

  function saveSunsets(daily) {
    if (!daily || !Array.isArray(daily.time) || !Array.isArray(daily.sunset)) return;
    const tripDates = new Set(Trip.days.map((d) => d.date));
    const map = Object.assign({}, Trip.store.get(SUNSET_KEY, {}));
    let changed = false;
    daily.time.forEach((date, i) => {
      const m = /T(\d{2}:\d{2})/.exec(daily.sunset[i] || "");
      if (m && tripDates.has(date) && map[date] !== m[1]) { map[date] = m[1]; changed = true; }
    });
    if (!changed) return;
    Trip.store.set(SUNSET_KEY, map);
    if (Trip.state.date && map[Trip.state.date]) renderDayHeader(Trip.state.date);
  }

  function loadWeather() {
    const cached = Trip.store.get(WEATHER_KEY, null);
    const fresh = cached && typeof cached.ts === "number" && Date.now() - cached.ts < WEATHER_TTL;
    if (fresh) { showWeather(cached); return; }
    if (weatherInflight || Date.now() - lastWeatherTry < RETRY_AFTER) return;
    if (typeof fetch !== "function") return;

    weatherInflight = true;
    lastWeatherTry = Date.now();
    const ctrl = typeof AbortController === "function" ? new AbortController() : null;
    const timer = setTimeout(() => ctrl && ctrl.abort(), 10000);
    fetch(WEATHER_URL, ctrl ? { signal: ctrl.signal } : undefined)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((json) => {
        const c = (json && json.current) || {};
        if (typeof c.temperature_2m === "number") {
          const w = {
            ts: Date.now(),
            temp: c.temperature_2m,
            feels: typeof c.apparent_temperature === "number" ? c.apparent_temperature : null,
            code: c.weather_code,
            isDay: c.is_day,
          };
          Trip.store.set(WEATHER_KEY, w);
          showWeather(w);
        } else {
          showWeather(null);
        }
        saveSunsets(json && json.daily);
      })
      .catch(() => showWeather(null))   // offline / blocked: the chip just stays hidden
      .finally(() => {
        clearTimeout(timer);
        weatherInflight = false;
      });
  }

  /* ── day tabs ───────────────────────────────────────────────── */
  function renderTabs() {
    const nav = document.getElementById("day-tabs");
    if (!nav) return;
    const list = h("div", { class: "shell-tabs", role: "tablist", "aria-label": "Choose a day" });
    els.tabs = Trip.days.map((day) => {
      const m = /^(\S+)\s+(.+)$/.exec(day.tab || "");
      const label = m
        ? [h("span", { class: "shell-tab__wd" }, m[1]), " ", h("span", { class: "shell-tab__d" }, m[2])]
        : h("span", { class: "shell-tab__d" }, day.tab || day.date);
      const dot = h("span", { class: "shell-tab__today", hidden: true }, h("span", { class: "sr-only" }, ", today"));
      const tab = h(
        "button",
        {
          type: "button",
          role: "tab",
          id: `shell-tab-${day.date}`,
          class: "shell-tab",
          "aria-selected": "false",
          "aria-controls": "day-header map timeline",
          tabindex: "-1",
          dataset: { date: day.date },
          onclick: () => Trip.selectDay(day.date),
        },
        label,
        dot
      );
      tab._today = dot;
      return tab;
    });
    list.append(...els.tabs);
    list.addEventListener("keydown", onTabKey);
    nav.textContent = "";
    nav.append(list);
    els.tabList = list;
    if (els.tabs[0]) els.tabs[0].tabIndex = 0;
    markToday();
  }

  function onTabKey(e) {
    const tabs = els.tabs;
    const i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    let j = null;
    if (e.key === "ArrowRight") j = (i + 1) % tabs.length;
    else if (e.key === "ArrowLeft") j = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") j = 0;
    else if (e.key === "End") j = tabs.length - 1;
    if (j == null) return;
    e.preventDefault();
    tabs[j].focus();
    Trip.selectDay(tabs[j].dataset.date);
  }

  function markToday() {
    today = Trip.time.now().date;
    els.tabs.forEach((t) => { t._today.hidden = t.dataset.date !== today; });
  }

  function selectTab(date) {
    let active = null;
    els.tabs.forEach((t) => {
      const on = t.dataset.date === date;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      if (on) active = t;
    });
    if (!active) return;
    if (els.day) els.day.setAttribute("aria-labelledby", active.id);
    scrollTabIntoView(active);
  }

  // Scroll only the tab strip (scrollIntoView would also move the page).
  function scrollTabIntoView(tab) {
    const list = els.tabList;
    if (!list || list.scrollWidth <= list.clientWidth + 1) return;
    const left = tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2;
    const max = list.scrollWidth - list.clientWidth;
    const target = Math.max(0, Math.min(max, left));
    if (typeof list.scrollTo === "function") list.scrollTo({ left: target, behavior: reducedMotion() ? "auto" : "smooth" });
    else list.scrollLeft = target;
  }

  /* ── day header ─────────────────────────────────────────────── */
  function prepareDayHeader() {
    els.day = document.getElementById("day-header");
    if (els.day) els.day.setAttribute("role", "tabpanel");
  }

  function renderDayHeader(date) {
    const root = els.day;
    if (!root) return;
    const day = Trip.getDay(date);
    root.textContent = "";
    if (!day) return;
    const sunsets = Trip.store.get(SUNSET_KEY, {}) || {};
    const sunset = typeof sunsets[date] === "string" ? sunsets[date] : null;
    const longDate = Trip.fmt.longDate(date);
    root.append(
      h("div", { class: "shell-day" },
        h("h2", { class: "shell-day__title" }, day.title || longDate),
        h("p", { class: "shell-day__meta" },
          h("time", { class: "shell-day__date", datetime: date }, longDate),
          sunset ? h("span", { class: "shell-day__sunset", html: Trip.icon("sunset") }, `Sunset ${sunset}`) : null
        ),
        day.note ? h("p", { class: "shell-day__note" }, day.note) : null
      )
    );
  }

  /* ── bottom nav ─────────────────────────────────────────────── */
  function renderNav() {
    const nav = document.getElementById("bottom-nav");
    if (!nav) return;
    els.badge = h("span", { class: "shell-nav__badge", "aria-hidden": "true", hidden: true });
    els.badgeSr = h("span", { class: "sr-only" });
    els.navItems = VIEWS.map((v) =>
      h(
        "button",
        {
          type: "button",
          class: "shell-nav__item",
          dataset: { nav: v.view },
          onclick: () => {
            if (Trip.state.view === v.view) window.scrollTo({ top: 0, behavior: reducedMotion() ? "auto" : "smooth" });
            else Trip.setView(v.view);
          },
        },
        h("span", { class: "shell-nav__icon", html: Trip.icon(v.icon) }, v.view === BADGE_VIEW ? els.badge : null),
        h("span", { class: "shell-nav__label" }, v.label, v.view === BADGE_VIEW ? els.badgeSr : null)
      )
    );
    nav.textContent = "";
    nav.append(h("div", { class: "shell-nav" }, els.navItems));
  }

  function updateBadge() {
    const badge = els.badge;
    if (!badge) return;
    const ids = [...new Set((Trip.data.bookings || []).map((b) => b && b.id).filter(Boolean))];
    const total = ids.length;
    const open = ids.filter((id) => !Trip.store.isBooked(id)).length;
    if (!total) {
      badge.hidden = true;
      els.badgeSr.textContent = "";
      return;
    }
    const complete = open === 0;
    badge.classList.toggle("is-complete", complete);
    if (complete && Trip.icon("check")) badge.innerHTML = Trip.icon("check");
    else badge.textContent = complete ? "\u2713" : String(open);
    els.badgeSr.textContent = complete ? ", all booked" : `, ${open} not booked yet`;
    badge.hidden = false;
  }

  function showView(view) {
    document.querySelectorAll("section[data-view]").forEach((s) => {
      s.hidden = s.dataset.view !== view;
    });
    els.navItems.forEach((b) => {
      if (b.dataset.nav === view) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    });
    window.scrollTo(0, 0);
  }

  /* ── housekeeping: date rollover, stale weather ─────────────── */
  function tick() {
    if (document.hidden) return;
    if (Trip.time.now().date !== today) markToday();
    loadWeather();
  }

  /* ── init ───────────────────────────────────────────────────── */
  Trip.Shell = {
    init() {
      const p = Trip.params && Trip.params.get("theme");
      if (THEMES.includes(p)) themeOverride = p;

      safely("header", renderHeader);
      safely("theme", () => applyTheme(currentTheme()));
      safely("tabs", renderTabs);
      safely("day header", prepareDayHeader);
      safely("nav", renderNav);
      safely("badge", updateBadge);

      Trip.on("day:select", ({ date }) => {
        safely("select day", () => selectTab(date));
        safely("day header", () => renderDayHeader(date));
      });
      Trip.on("view:change", ({ view }) => safely("view", () => showView(view)));
      Trip.on("booking:change", () => safely("badge", updateBadge));
      Trip.on("theme:change", ({ theme }) => {
        themeOverride = null;
        safely("theme", () => applyTheme(THEMES.includes(theme) ? theme : "auto"));
      });
      window.addEventListener("storage", (e) => {
        if (e.key == null || e.key === "prague26:booked") safely("badge", updateBadge);
      });

      safely("weather", loadWeather);
      setInterval(() => safely("tick", tick), 60 * 1000);
      document.addEventListener("visibilitychange", () => safely("tick", tick));
    },
  };
})();
