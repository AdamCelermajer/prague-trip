# Prague trip companion

A small, phone-first web app for our trip to Prague, Saturday 19 – Tuesday 22 December 2026. It shows:

- a Now / Next card for the current stop. Before the trip it shows tomorrow's first stop.
- a map and a timeline for each day, with walking routes. On Sunday's split hour, Adam's and Gal's stops are shown as two separate branches.
- photos, prices, opening hours and notes for each stop, with one-tap Google Maps directions;
- **Book:** the reservations to make, each with a tick box, a booking link and a phone number when we have them;
- **Buy:** tickets and other things to pay for, by day, with prices and a "bought" tick;
- **Budget:** an estimated total for the two of us, per day and for the whole trip;
- **Tips:** practical tips.

"Who's using this phone?" (Both / Adam / Gal) on the Now card sets whose plan this phone follows. On Adam's phone, for example, Gal's split-hour stops are dimmed or skipped. Ticks, the flight time and this setting are saved on each phone. They don't sync between phones.

It's plain HTML, CSS and JavaScript with no build step. It works offline once you've opened it, which helps on roaming data.

**Live:** https://adamcelermajer.github.io/prague-trip/

## Change the plan: edit `data.js`

Everything the app shows comes from `data.js`. The comment at the top of that file documents each field. In short:

- **`home`**: the apartment's name, address, coordinates and Google Maps search text.
- **`days`**: one entry per day. Each day has these fields:
  - `date` (`"2026-12-19"`), `tab` (`"Sat 19"`), `title` and `note`;
  - `stops`: the day's stops, in time order.
  - The app takes the trip's date range ("19–22 Dec") from the first and last day.
- **Each stop** has these fields:
  - `id`: unique and stable. "Done" ticks are saved under it, so don't rename it mid-trip.
  - `time`: `"HH:MM"`, 24-hour Prague time. The app uses it for sorting and for the Now / Next card.
  - `end` *(optional)*: an end time. The stop then shows as `"15:00–17:00"`, and the Now card says "until 17:00".
  - `label` *(optional)*: shown instead of the time, e.g. `"Evening"`.
  - `optional` *(optional)*: `true` shows an "Optional" tag.
  - `who` *(optional)*: `"Adam"` or `"Gal"` if only that person goes. Leave it out for stops you do together. A split looks like this: a shared stop, then each person's own stops (they may overlap in time), then the next shared stop, where you meet again.
  - `name`, `address`, and `district` (e.g. `"Praha 1"`, shown on the Now / Next plate).
  - `lat`, `lng`: the coordinates. Copy them from OpenStreetMap or Google Maps (right-click the spot). Stops that share a building can share coordinates; the map then combines or offsets their tags.
  - `home` *(optional)*: `true` if the stop is at the apartment. It then uses the home marker and coordinates, so leave out `lat`/`lng`.
  - `mode`: how you get there from the previous stop:
    - `"walk"`: walking directions, and a dotted route along the streets;
    - `"tram"` or `"taxi"`: transit directions, and a dashed straight line.
  - `getThere` *(optional)*: one line on how to get there.
  - `summary`: one line for the timeline.
  - `price` *(optional)*: one line, e.g. `"Adult 200 CZK, student under 26: 150 CZK"`.
  - `hours` *(optional)*: that day's opening hours, in one line.
  - `booking` *(optional)*: the `id` of an entry in `bookings`. The stop then shows "Booked" or "Not booked yet".
  - `todo`: a list of "things to do" bullets.
  - `vegan` *(optional)*: a note on the vegan options.
  - `info` *(optional)*: more practical lines (cash or card, stairs, lockers…).
  - `photos`: the search text for Wikimedia Commons photos.
  - `cat` and `wiki` *(optional)*: fallbacks if the photo search fails. `cat` is a Commons category; `wiki` is an English Wikipedia article whose images are used.
  - `maps`: the search text for "Open in Google Maps". Include "Prague", so Google finds the right place.
  - `flight` *(optional)*: `true` for the airport stop. You enter the flight time in the app (on the Now card on the last day). The stop's time is then the flight time minus `leaveBefore` minutes.
  - `leaveBefore` *(optional)*: for the airport stop, how many minutes before departure to leave. The default is `180`.
- **`bookings`** (the Book tab): `{ id, title, date, time, stop, url, phone, note }`.
  - `stop` is the stop's `id`, and that stop's `booking` must point back to this entry.
  - `url` must start with `https://`. Write `phone` as `"+420 123 456 789"`. Use `null` for anything you don't have yet.
- **`buy`** (the Buy and Budget tabs): `{ id, date, stop, title, price, czk, per, people, total, estimate, note }`.
  - `date`: `null` means "any day" (e.g. transport tickets).
  - `price`: the text people read, e.g. `"200 CZK (150 student under 26)"`.
  - `czk`: the number the budget adds up. Use `null` if the price is unknown; the Budget tab then lists the item as not priced instead of guessing.
  - `per`: `"person"` or `"group"` (one price for both of you, e.g. a taxi ride).
  - `people`: how many of you pay. The default is 2; use 1 for, e.g., Adam's buffet.
  - `total` *(optional)*: CZK for both together, if you pay different amounts (e.g. one student price).
  - `estimate`: `true` if `czk` is a guess. The budget then shows "≈".
  - Each day's budget is the sum of its items, each counted as `total`, else `czk × people` (per person), else `czk` (per group).
- **`tips`** (the Tips tab): sections of the form `{ title, items }`. A section can also have:
  - `phrase` (`{ cz, en, say }`, where `say` is how to pronounce it);
  - `places` (`{ name, where, note, maps }`).

Some common edits:

- **Move a stop:** change its `time` (and `end`). Keep each day's stops in time order.
- **Add a stop:** copy a similar stop, give it a new unique `id`, and set `time`, `name`, `address`, `lat`/`lng`, `mode` and `summary`.
- **Add a booking link:** fill in `url` and/or `phone` in `bookings`.
- **Add a price:** add a `buy` entry, or set its `czk` once you know it.

Keep the file valid JavaScript: commas between entries, and quotes around text. To check it, open the app locally (see below) and look for errors in the browser console.

## Redeploy

```sh
# 1. Bump VERSION at the top of sw.js (e.g. "2026-12-19.2"), so phones fetch the new files.
# 2. Commit and push to main:
git add -A && git commit -m "Update plan" && git push
# 3. Optional: check that GitHub Pages has rebuilt it ("built"):
gh api repos/AdamCelermajer/prague-trip/pages/builds/latest --jq .status
```

GitHub Pages rebuilds in about a minute. When you're online, the app fetches `data.js` from the network first, so your changes show up on the next reload. Map tiles and photos stay cached across deploys. To clear those too, bump `RUNTIME` in `sw.js`.

## Run locally and test

```sh
python3 -m http.server 8000
# then open http://localhost:8000/
```

Use `localhost`, not `127.0.0.1`. The service worker only registers on https or on `localhost`.

To test, add these overrides to the URL. You can combine them, e.g. `?now=2026-12-20T13:50&theme=dark`.

| Override | Effect |
|---|---|
| `?now=2026-12-20T13:50` | Pretends it's that time in Prague (the clock keeps ticking from there). Try a date before the trip, too. |
| `?pos=50.0875,14.4213` | Fakes your GPS position. |
| `?theme=dark` / `?theme=light` | Forces a colour theme. |

To see one person's plan, use the "Who's using this phone?" switch on the Now card.

## Credits

- Map data and map tiles © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
- Walking routes: [FOSSGIS](https://routing.openstreetmap.de/) OSRM routing server (routing.openstreetmap.de).
- Photos: [Wikimedia Commons](https://commons.wikimedia.org/) contributors. Each photo keeps its own author and licence.
- Weather and sunset: [Open-Meteo](https://open-meteo.com/).
- Map library: [Leaflet](https://leafletjs.com/).
