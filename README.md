# Prague trip companion

A small, phone-first web app for a five-day trip to Prague (Fri 18 – Tue 22 December 2026). It shows:

- a Now / Next card for the current stop;
- a map and timeline for each day, with walking routes;
- photos and notes for each stop, with one-tap Google Maps directions;
- a packing and booking checklist, and practical tips.

It's plain HTML, CSS and JavaScript with no build step. It works offline once you've opened it, which helps on roaming data.

**Live:** `https://adamcelermajer.github.io/prague-trip/` *(placeholder until the first deploy is confirmed)*

## Change the plan: edit `data.js`

Everything the app shows comes from `data.js`. The comment at the top of that file documents each field. In short:

- **`home`**: the apartment's name, address, coordinates and Google Maps search text.
- **`days`**: one entry per day, each with these fields:
  - `date` (`"2026-12-18"`), `tab` (`"Fri 18"`), `title`, `note`;
  - `stops`: the day's stops, in order.
- **Each stop** has these fields:
  - `id`: unique and stable. "Done" ticks are saved under it, so don't rename it mid-trip.
  - `time`: `"HH:MM"`, 24-hour Prague time. The app uses it for sorting and for the Now / Next card.
  - `label` *(optional)*: shown instead of the time, e.g. `"Evening"`.
  - `optional` *(optional)*: `true` shows an "Optional" tag.
  - `name`, `address`, and `district` (e.g. `"Praha 1"`, shown on the Now / Next plate).
  - `lat`, `lng`: the coordinates. Copy them from OpenStreetMap or Google Maps (right-click the spot).
  - `home` *(optional)*: `true` if the stop is at the apartment. It then uses the home marker and coordinates, so leave out `lat`/`lng`.
  - `mode`: how you get there from the previous stop:
    - `"walk"`: walking directions and a dotted route along the streets;
    - `"tram"` or `"taxi"`: transit directions and a dashed straight line.
  - `getThere` *(optional)*: one line on how to get there.
  - `summary`: one line for the timeline.
  - `todo`: a list of "things to do" bullets.
  - `vegan` *(optional)*: a note on the vegan options.
  - `info` *(optional)*: lines on opening hours, prices or booking.
  - `photos`: the search text for Wikimedia Commons photos.
  - `cat` and `wiki` *(optional)*: fallbacks if the photo search fails. `cat` is a Commons category; `wiki` is an English Wikipedia article whose images are used.
  - `maps`: the search text for "Open in Google Maps".
  - `flight` *(optional)*: `true` for the airport stop. Its time becomes your flight time minus 3 hours, and you set the flight time in the app.
- **`checklist`**: items of the form `{ id, text }`. You can also add your own items in the app.
- **`tips`**: sections of the form `{ title, items }`. A section can also have:
  - `phrase` (`{ cz, en }`);
  - `places` (`{ name, where, note, maps }`).

Keep the file valid JavaScript: commas between entries, and quotes around text. To check it, open the app locally (see below) and look for errors.

## Redeploy

```sh
# 1. Bump VERSION at the top of sw.js (e.g. "2026-12-19.1"), so phones fetch the new files.
# 2. Commit and push:
git add -A && git commit -m "Update plan" && git push
```

GitHub Pages rebuilds in about a minute. When you're online, the app fetches `data.js` from the network first, so your changes show up on the next reload. Map tiles and photos stay cached across deploys. To clear those too, bump `RUNTIME` in `sw.js`.

## Run locally and test

```sh
python3 -m http.server 8000
# then open http://localhost:8000/
```

Use `localhost`, not `127.0.0.1`. The service worker only registers on https or on `localhost`.

To test, add these overrides to the URL. You can combine them, e.g. `?now=2026-12-19T12:50&theme=dark`.

| Override | Effect |
|---|---|
| `?now=2026-12-18T10:20` | Pretends it's that time in Prague (the clock keeps ticking from there). |
| `?pos=50.0875,14.4213` | Fakes your GPS position. |
| `?theme=dark` / `?theme=light` | Forces a colour theme. |

## Credits

- Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
- Map tiles © [CARTO](https://carto.com/attributions) (Voyager).
- Walking routes: [FOSSGIS](https://routing.openstreetmap.de/) OSRM routing server (routing.openstreetmap.de).
- Photos: [Wikimedia Commons](https://commons.wikimedia.org/) contributors. Each photo keeps its own author and licence.
- Weather and sunset: [Open-Meteo](https://open-meteo.com/).
- Map library: [Leaflet](https://leafletjs.com/).
