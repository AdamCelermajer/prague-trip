/*
  Trip data. Edit this file to change the plan; the app reads everything from here.

  Day fields
    date      "YYYY-MM-DD"; tab: short tab text ("Sat 19"); title; note (one or two lines under the title)

  Stop fields
    id        unique, stable string (done/not-done state is saved under it)
    time      "HH:MM" 24 h, Prague time. Used for sorting and the Now / Next card.
    end       optional "HH:MM" end time (shown as "15:00–17:00")
    label     optional text shown instead of the time (e.g. "Evening")
    optional  true for optional stops (shown with an "Optional" tag)
    who       optional "Adam" or "Gal": only that person goes (a split hour). Stops without it are for both.
    name      stop name
    address   street address
    district  Prague district shown on the Now / Next plate ("Praha 1")
    lat,lng   coordinates (geocoded against OpenStreetMap, Dec 2026)
    home      true if the stop is at the apartment (uses the home marker and home coordinates)
    mode      how you get there from the previous stop: "walk" | "tram" | "taxi"
              walk -> Google Maps walking directions + street-following dotted line
              tram / taxi -> Google Maps transit directions + dashed straight line
    getThere  one line on how to get there from the previous stop
    summary   one line shown in the timeline
    price     optional one-line price shown in the sheet ("Adult 200 CZK, student 150 CZK")
    hours     optional one-line opening hours on that date
    booking   optional id of an entry in TRIP.bookings
    todo      "things to do" bullets
    vegan     note for Gal (optional)
    info      more practical lines: booking, cash/card, stairs... (optional)
    files     hand-picked Wikimedia Commons photos [{title, thumb, page, credit, caption}], shown first;
              [] = no good photos (the sheet links to Google Images and Maps instead)
    photos    Wikimedia Commons search text for the photo strip
    cat       Commons category used if the search fails (optional)
    wiki      English Wikipedia article whose images are a last fallback (optional)
    maps      text for "Open in Google Maps"
    flight    true for the airport stop: its time is your flight time minus leaveBefore minutes
    leaveBefore  minutes before departure to leave (airport stop; default 180)

  bookings (Book tab): {id, title, date, time, stop, url, phone, note}
  buy (Buy + Budget tabs): {id, date (null = any day), stop, title, price (text), czk (number),
       per "person" | "group", people (how many of you pay, default 2), total (CZK for both, overrides),
       estimate (true if czk is a guess), note}
       Budget per day = sum of total, or czk x people (per person), or czk (per group).
  tips (Tips tab): {title, items, phrase?, places?}
*/
window.TRIP = {
  "timezone": "Europe/Prague",
  "home": {
    "name": "Residence Masná",
    "address": "Masná 1059/5, 110 00 Praha 1 – Staré Město",
    "lat": 50.08945,
    "lng": 14.42369,
    "maps": "Residence Masná, Masná 5, Prague"
  },
  "days": [
    {
      "date": "2026-12-19",
      "tab": "Sat 19",
      "title": "Alchemy, lunch, then pool and saunas",
      "note": "Bring cash for the alchemy tour (cash only). Maitrea opens at 12:00. After Palladium, a taxi out to Infinit Step for ping pong, saunas and the pool.",
      "stops": [
        {
          "id": "sat-alchemy",
          "time": "10:30",
          "name": "Speculum Alchemiae",
          "address": "Haštalská 795/1, 110 00 Praha 1",
          "district": "Praha 1",
          "lat": 50.09076,
          "lng": 14.42256,
          "mode": "walk",
          "getThere": "From the apartment: walk 4 min (~300 m) north via Dlouhá and Kozí to Haštalská",
          "summary": "Hidden alchemist's lab under a Renaissance house; 30-min guided tour, cash only",
          "price": "Adult 200 CZK, student 15–26 with ID 150 CZK; cash only (CZK, EUR or USD)",
          "todo": [
            "Browse the front shop while you wait: old wooden shelves, a painted ceiling, dried herbs and taxidermy. The guide calls your tour from here.",
            "In the study, the guide opens a hidden door in the bookcase. Steps behind it lead down into the underground tunnel.",
            "See the cellar workshop and lab, with furnaces, glass vessels, barrels and tools. The museum says Rudolf II's alchemists brewed elixirs here.",
            "Hear the legends: the lab found after the 2002 floods, tunnels said to run to Prague Castle, and the fiery goat-drawn carriage outside.",
            "At the end, the shop sells wax-sealed herbal elixirs made to the house's 'eternal youth' recipe."
          ],
          "photos": "Speculum Alchemiae",
          "maps": "Speculum Alchemiae, Haštalská 1, Prague",
          "info": [
            "Cash only: CZK, EUR or USD. Adult 200 CZK (10 EUR), student 150 CZK (8 EUR). Paying in CZK is cheaper.",
            "No online booking. Reserve on +420 773 645 234 or at info@alchemiae.cz, or walk in and take the next free tour.",
            "Group size is limited by the narrow tunnels, so on a December Saturday arrive by 10:15.",
            "There are steps down and uneven floors, and the caverns are tight. Wear sensible shoes.",
            "Photos and video are allowed, but no flash.",
            "Christmas hours: open 10:00–18:00 every day to 23 Dec, closed 24–25 Dec."
          ],
          "cat": "Speculum Alchemiae",
          "hours": "Sat 19 Dec 2026: 10:00–18:00, 30-min tours on the hour and half hour (last about 17:30)",
          "booking": "book-alchemy",
          "files": [
            {
              "title": "File:Praha Stare Mesto Hastalska 1 Speculum Alchymiae.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b1/Praha_Stare_Mesto_Hastalska_1_Speculum_Alchymiae.jpg/500px-Praha_Stare_Mesto_Hastalska_1_Speculum_Alchymiae.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Praha_Stare_Mesto_Hastalska_1_Speculum_Alchymiae.jpg",
              "credit": "JiriMatejicek, CC BY-SA 4.0",
              "caption": "Museum entrance on Haštalská 1"
            },
            {
              "title": "File:Alchemisten Museum Prag 3.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c6/Alchemisten_Museum_Prag_3.jpg/500px-Alchemisten_Museum_Prag_3.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Alchemisten_Museum_Prag_3.jpg",
              "credit": "Edelmauswaldgeist, CC BY-SA 4.0",
              "caption": "Underground alchemist's laboratory"
            },
            {
              "title": "File:Alchemisten Museum Prag 2.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9b/Alchemisten_Museum_Prag_2.jpg/500px-Alchemisten_Museum_Prag_2.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Alchemisten_Museum_Prag_2.jpg",
              "credit": "Edelmauswaldgeist, CC BY-SA 4.0",
              "caption": "Bookcase hiding the secret passage"
            },
            {
              "title": "File:Alchemisten Museum Prag 8.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5d/Alchemisten_Museum_Prag_8.jpg/500px-Alchemisten_Museum_Prag_8.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Alchemisten_Museum_Prag_8.jpg",
              "credit": "Edelmauswaldgeist, CC BY-SA 4.0",
              "caption": "Vaulted lab with the old furnace"
            },
            {
              "title": "File:Alchemisten Museum Prag 1.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/85/Alchemisten_Museum_Prag_1.jpg/500px-Alchemisten_Museum_Prag_1.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Alchemisten_Museum_Prag_1.jpg",
              "credit": "Edelmauswaldgeist, CC BY-SA 4.0",
              "caption": "Reception room with the alchemist's desk"
            }
          ]
        },
        {
          "id": "sat-maitrea",
          "time": "12:00",
          "name": "Maitrea",
          "address": "Týnská ulička 1064/6, 110 00 Praha 1",
          "district": "Praha 1",
          "lat": 50.08839,
          "lng": 14.42245,
          "mode": "walk",
          "getThere": "From Speculum Alchemiae: walk 4 min (about 320 m) via Kozí, then Týnská ulička",
          "summary": "Vegetarian lunch behind Týn Church; most dishes vegan and marked V on the menu",
          "todo": [
            "Gal: Thai yellow curry (375 CZK) or udon with peanut-ginger sauce and tempeh (375 CZK), both marked V.",
            "Adam: goulash on dark beer with Karlovy Vary dumplings (355 CZK) or the vegetarian svíčková (355 CZK).",
            "Share a vegan dessert: Dubai tart (215 CZK) or plum-apple chia pudding (175 CZK).",
            "Try a house lemonade: lavender, ginger or mint with lemon, 115 CZK for 0.35 l.",
            "Ask for the bill by about 12:50: HipStar opens at 13:00, 2 min away."
          ],
          "vegan": "Dishes marked V are vegan. Mains: Thai yellow curry 375 CZK, udon with tempeh 375, Asian wok with seitan 365, Healthy poké with baked tofu 325, Tom Yum soup with kimchi 325. Goulash (355) and the Maitrea burger (365) come vegan on request. Starters: hummus 185, guacamole 165, edamame 115. Skip tiramisu and the gluten-free cake (not V), the gorgonzola lasagne, quesadillas and halloumi burger.",
          "photos": "Týnská ulička",
          "cat": "Týnská ulička",
          "maps": "Maitrea, Týnská ulička 6, Prague",
          "info": [
            "Sat 19 Dec: 12:00–23:00; limited kitchen 16:00–17:30",
            "Weekday lunch menu (175 CZK main) runs Mon–Fri only; Saturday is à la carte",
            "Fully vegetarian: no meat or fish; 'nemaso' on the menu means meat substitute",
            "Booking free online (90-min table) or +420 221 711 631 during opening hours",
            "Might be cash only: carry some CZK"
          ],
          "price": "No weekend lunch menu: à la carte mains 315–375 CZK, starters 115–185 CZK, lemonades 105–115 CZK",
          "hours": "Sat 19 Dec 2026: 12:00–23:00; limited kitchen 16:00–17:30; hot kitchen closes 22:00",
          "booking": "book-maitrea",
          "files": [
            {
              "title": "File:Praha, Týnská ulička 01.JPG",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/26/Praha%2C_T%C3%BDnsk%C3%A1_uli%C4%8Dka_01.JPG/500px-Praha%2C_T%C3%BDnsk%C3%A1_uli%C4%8Dka_01.JPG",
              "page": "https://commons.wikimedia.org/wiki/File:Praha,_T%C3%BDnsk%C3%A1_uli%C4%8Dka_01.JPG",
              "credit": "Sefjo, CC BY-SA 3.0",
              "caption": "Týnská ulička 6 with the Maitrea sign, left"
            },
            {
              "title": "File:Streets of Prague 3.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/df/Streets_of_Prague_3.jpg/500px-Streets_of_Prague_3.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Streets_of_Prague_3.jpg",
              "credit": "Slyronit, CC BY-SA 4.0",
              "caption": "Týnská ulička toward Týn Church; Maitrea at left"
            },
            {
              "title": "File:Praha, Týnská ulička 03.JPG",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1a/Praha%2C_T%C3%BDnsk%C3%A1_uli%C4%8Dka_03.JPG/500px-Praha%2C_T%C3%BDnsk%C3%A1_uli%C4%8Dka_03.JPG",
              "page": "https://commons.wikimedia.org/wiki/File:Praha,_T%C3%BDnsk%C3%A1_uli%C4%8Dka_03.JPG",
              "credit": "Sefjo, CC BY-SA 3.0",
              "caption": "Street: Týnská ulička, the lane Maitrea is on"
            }
          ]
        },
        {
          "id": "sat-hipstar",
          "time": "13:00",
          "name": "HipStar retro-vintage store",
          "address": "Štupartská 641/3, 110 00 Praha 1",
          "district": "Praha 1",
          "lat": 50.08771,
          "lng": 14.42367,
          "mode": "walk",
          "getThere": "From Maitrea: walk 2 min (about 150 m) along Týnská ulička to Štupartská",
          "summary": "Retro-vintage clothes behind Týn Church: leather jackets, denim, warm coats",
          "todo": [
            "Start with the leather and sheepskin-lined jackets, the section reviewers rate highest.",
            "Look for warm coats for the cold week: Carhartt and The North Face jackets, trench coats.",
            "Dig through vintage jeans and denim jackets, plus retro sweatshirts and accessories.",
            "Check zips, linings and seams before paying; prices are fair for the centre but above ordinary thrift shops."
          ],
          "photos": "Štupartská Praha",
          "maps": "HipStar retro-vintage store, Štupartská 3, Prague",
          "info": [
            "Sat 19 Dec: 13:00–19:00; closed Mondays",
            "Carry some CZK in case cards aren't taken",
            "Phone +420 724 255 035; Instagram @hipstar_shop",
            "Rated 4.6/5 from 117 Google reviews (via Zlatá firma, Apr 2026)"
          ],
          "cat": "Štupartská",
          "hours": "Sat 19 Dec 2026: 13:00–19:00 (Google listing: Tue–Sun 13:00–19:00, Mon closed)",
          "files": [
            {
              "title": "File:Praha Stare Mesto Ungelt cp641-4.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/82/Praha_Stare_Mesto_Ungelt_cp641-4.jpg/500px-Praha_Stare_Mesto_Ungelt_cp641-4.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Praha_Stare_Mesto_Ungelt_cp641-4.jpg",
              "credit": "JiriMatejicek, CC BY-SA 3.0",
              "caption": "Ungelt house čp. 641, HipStar's building"
            },
            {
              "title": "File:Praha, Týn 4 (2).jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9b/Praha%2C_T%C3%BDn_4_%282%29.jpg/500px-Praha%2C_T%C3%BDn_4_%282%29.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Praha,_T%C3%BDn_4_(2).jpg",
              "credit": "Palickap, CC BY-SA 4.0",
              "caption": "Ungelt courtyard with house čp. 641"
            },
            {
              "title": "File:Štupartská 642 (Teynhof, Prag).jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ad/%C5%A0tupartsk%C3%A1_642_%28Teynhof%2C_Prag%29.jpg/500px-%C5%A0tupartsk%C3%A1_642_%28Teynhof%2C_Prag%29.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:%C5%A0tupartsk%C3%A1_642_(Teynhof,_Prag).jpg",
              "credit": "Ricardalovesmonuments, CC BY-SA 4.0",
              "caption": "Ungelt's Štupartská side, next door"
            },
            {
              "title": "File:Praha, Staré Město, Štupartská (2).jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8e/Praha%2C_Star%C3%A9_M%C4%9Bsto%2C_%C5%A0tupartsk%C3%A1_%282%29.jpg/500px-Praha%2C_Star%C3%A9_M%C4%9Bsto%2C_%C5%A0tupartsk%C3%A1_%282%29.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Praha,_Star%C3%A9_M%C4%9Bsto,_%C5%A0tupartsk%C3%A1_(2).jpg",
              "credit": "PatrikPaprika, CC BY-SA 3.0",
              "caption": "Street: Štupartská toward Týn Church"
            }
          ]
        },
        {
          "id": "sat-sportisimo",
          "time": "13:20",
          "name": "Sportisimo, Palladium (level -2)",
          "address": "Palladium, level -2, zone B (náměstí Republiky side), náměstí Republiky 1078/1, 110 00 Praha 1",
          "district": "Praha 1",
          "lat": 50.08921,
          "lng": 14.4286,
          "mode": "walk",
          "getThere": "From HipStar: walk about 7 min (550 m) down Celetná, through the Powder Tower and across náměstí Republiky to Palladium's main entrance, then the escalators to level -2",
          "summary": "Cheap swimsuits and flip-flops at Sportisimo, Palladium level -2, before the pool",
          "todo": [
            "Take the escalators to level -2, zone B (náměstí Republiky side). Sportisimo is the mall's big sports store.",
            "Go to the swimming section. AQUOS and Axis (Sportisimo's own brands) and Arena or Speedo sale items cost about 200–330 CZK.",
            "Get real swimwear: trunks or briefs for Adam, a one-piece or bikini for Gal. The pool doesn't allow clothing or underwear.",
            "Get one pair of flip-flops or pool slides each with non-slip soles. The cheapest AQUOS pairs cost about 50 CZK.",
            "Keep it to about 20 min, so a taxi from náměstí Republiky at about 13:45 reaches Infinit Step by 14:00."
          ],
          "photos": "Palladium Praha",
          "cat": "Palladium (Prague)",
          "maps": "Sportisimo, Palladium, náměstí Republiky 1, Prague",
          "info": [
            "Sat 19 Dec: 9:00–21:00. Phone +420 226 292 504, palladium@sportisimo.cz",
            "Big chain store, so cards should be fine",
            "A few hundred CZK in total is below the 2,001 CZK tax-free minimum, so no form is needed",
            "Backup in Palladium: Calzedonia, a swimwear specialist (pricier; ask about winter stock)",
            "Backup at Infinit Step: the wellness reception sells beach shoes. There's no sign it sells or rents swimsuits.",
            "Towels and sheets are included in the wellness ticket, so you don't need to buy them"
          ],
          "wiki": "Palladium (Prague)",
          "price": "Swimwear about 200–330 CZK, flip-flops about 50–250 CZK (Sportisimo e-shop prices, 18 Dec)",
          "hours": "Sat 19 Dec 2026: 9:00–21:00 (the store page shows the same hours every day; the building is open 7:00–23:00)",
          "files": [
            {
              "title": "File:Vánoce Praha Palladium 2021 2.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/38/V%C3%A1noce_Praha_Palladium_2021_2.jpg/500px-V%C3%A1noce_Praha_Palladium_2021_2.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:V%C3%A1noce_Praha_Palladium_2021_2.jpg",
              "credit": "Karelj, CC BY-SA 4.0",
              "caption": "Palladium at Christmas, náměstí Republiky"
            },
            {
              "title": "File:Nákupní centrum Palladium.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cd/N%C3%A1kupn%C3%AD_centrum_Palladium.jpg/500px-N%C3%A1kupn%C3%AD_centrum_Palladium.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:N%C3%A1kupn%C3%AD_centrum_Palladium.jpg",
              "credit": "Marketing Palladium, CC BY-SA 4.0",
              "caption": "Palladium facade on náměstí Republiky"
            },
            {
              "title": "File:Interior of Palladium, Prague (02).jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/39/Interior_of_Palladium%2C_Prague_%2802%29.jpg/500px-Interior_of_Palladium%2C_Prague_%2802%29.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Interior_of_Palladium,_Prague_(02).jpg",
              "credit": "Anaj7, CC BY-SA 4.0",
              "caption": "Palladium atrium and escalators"
            },
            {
              "title": "File:Palladium (6).jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/25/Palladium_%286%29.jpg/500px-Palladium_%286%29.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Palladium_(6).jpg",
              "credit": "Elekes Andor, CC BY-SA 4.0",
              "caption": "Escalators inside Palladium"
            },
            {
              "title": "File:Palladium (7).jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dd/Palladium_%287%29.jpg/500px-Palladium_%287%29.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Palladium_(7).jpg",
              "credit": "Elekes Andor, CC BY-SA 4.0",
              "caption": "Shops on a lower Palladium level"
            }
          ]
        },
        {
          "id": "sat-pingpong",
          "time": "14:00",
          "end": "15:00",
          "optional": true,
          "name": "Table tennis at Infinit Step (Sportcentrum Step)",
          "address": "Malletova 2350/6, 190 00 Praha 9 – Libeň",
          "district": "Praha 9",
          "lat": 50.10126,
          "lng": 14.48353,
          "mode": "taxi",
          "getThere": "From Palladium: Bolt/Liftago from the náměstí Republiky entrance, ~15 min, ~230–380 CZK. Or tram 8 from Náměstí Republiky to Balabenka (8 stops, ~17 min), then walk ~5 min.",
          "summary": "Optional hour of table tennis, 210 CZK per table; book online or by phone",
          "todo": [
            "Check in at reception with your booking (or ask for a free table) and rent two paddles (40 CZK each) and a ball (10 CZK).",
            "Play until 15:00, then move straight on to the Water and Sauna World in the same complex for your wellness slot.",
            "Bring clean indoor trainers and a T-shirt in your bag, since you'll arrive straight from Palladium.",
            "If no table is free, ask about a badminton court (370 CZK/hour) or squash (360 CZK/hour), or just start wellness at 14:00."
          ],
          "photos": "Balabenka",
          "maps": "Sportcentrum Step, Malletova 2350/6, Praha 9",
          "info": [
            "Table tennis is offered all year (summer and winter), per the official sports centre page. The site doesn't say how many tables there are.",
            "Booking: online at memberzone.cz (EMA reservation system) or by phone at reception, +420 733 141 630. The centre asks you not to book or cancel by email.",
            "Weekday rates are 180 CZK (7:00–15:00) and 240 CZK (15:00–22:30); weekends are 210 CZK all day. Sports have no student discount (that's only for wellness).",
            "Entrance: the main entrance to the Water and Sauna World faces the free outdoor car park, with Hotel Step opposite. Ask there for the sports hall.",
            "Cancellation terms aren't on the website, so ask when you book. Indoor shoes are usual in sports halls (house rule not checked)."
          ],
          "price": "Table 210 CZK per hour (Sat–Sun rate); paddle rental 40 CZK, ball 10 CZK",
          "hours": "Sat 19 Dec 2026: sports centre 7:00–22:30 (pool 7:00–22:30, saunas 9:00–22:30)",
          "booking": "book-pingpong",
          "files": [
            {
              "title": "File:Praha Liben Malletova 4 Hotel Step.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/30/Praha_Liben_Malletova_4_Hotel_Step.jpg/500px-Praha_Liben_Malletova_4_Hotel_Step.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Praha_Liben_Malletova_4_Hotel_Step.jpg",
              "credit": "JiriMatejicek, CC BY-SA 3.0",
              "caption": "Wellness Hotel Step complex, Malletova"
            },
            {
              "title": "File:Libeň, Malletova 4, hotel Step, z Holešovické přeložky.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9b/Libe%C5%88%2C_Malletova_4%2C_hotel_Step%2C_z_Hole%C5%A1ovick%C3%A9_p%C5%99elo%C5%BEky.jpg/500px-Libe%C5%88%2C_Malletova_4%2C_hotel_Step%2C_z_Hole%C5%A1ovick%C3%A9_p%C5%99elo%C5%BEky.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Libe%C5%88,_Malletova_4,_hotel_Step,_z_Hole%C5%A1ovick%C3%A9_p%C5%99elo%C5%BEky.jpg",
              "credit": "ŠJů, CC BY 4.0",
              "caption": "Hotel Step seen from the railway"
            },
            {
              "title": "File:Entrance to Hotel Step, Prague.JPG",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/12/Entrance_to_Hotel_Step%2C_Prague.JPG/500px-Entrance_to_Hotel_Step%2C_Prague.JPG",
              "page": "https://commons.wikimedia.org/wiki/File:Entrance_to_Hotel_Step,_Prague.JPG",
              "credit": "BrokenSphere, CC BY-SA 3.0",
              "caption": "Hotel Step entrance (2004)"
            }
          ]
        },
        {
          "id": "sat-wellness",
          "time": "15:00",
          "end": "17:00",
          "name": "Infinit Step: sauna world and water world",
          "address": "Malletova 2350/6, 190 00 Praha 9 – Libeň",
          "district": "Praha 9",
          "lat": 50.10149,
          "lng": 14.48338,
          "mode": "walk",
          "getThere": "From the ping pong (same building): back to reception for the wellness chip watch, then the changing rooms, ~5 min. If you skipped ping pong: Bolt from Palladium.",
          "summary": "Six saunas, ceremonies every 30 min, pool and whirlpool; towel and sheet included",
          "price": "Sat 120 min 620 CZK, 90 min 550 CZK; student 570 / 500 CZK; +5 CZK per extra minute",
          "todo": [
            "Catch an Aufguss ceremony (10–15 min) at 15:30 or 16:30; the herbal sauna has one at 15:50. Be inside before it starts.",
            "Try the six saunas: Finnish, salt, honey, herbal, silent (no talking) and the big outdoor Aufguss sauna. Stay 8–13 min per round.",
            "Cool down between rounds: shower first, then the 10–15 °C cooling pool or the Finnish bucket.",
            "Warm up in the water world: 30 °C pool, 34 °C relaxation pool and whirlpool, steam bath and the Floating Sauna.",
            "Rest on the swinging loungers in the quiet relaxation room. There's free water in the relax lounge."
          ],
          "photos": "Malletova hotel Step",
          "maps": "Infinit Step, Malletova 2350/6, Prague 9",
          "vegan": "The sauna bar sells hot and cold drinks, coffee, and sweet and savoury snacks, but no menu is online, so ask what's vegan. Safe picks: black coffee or tea, juice, the free water. For snacks, ask 'Je to veganské?' and check for milk or egg. Own food isn't allowed, so Gal should eat well at Maitrea first. The complex's Sezio restaurant (daily menu) sits outside the wellness zone; its vegan options are unverified.",
          "info": [
            "Reception gives each of you a chip watch: it locks your locker and the valuables safe and records bar orders. Losing it costs a fee.",
            "Included: one towel and one sheet each. Extra towels or sheets cost extra; bathrobes aren't listed as included, so ask.",
            "The clock starts at the turnstile; changing-room time is free. Every extra minute is 5 CZK, so be back through the turnstile by 17:00.",
            "Take your shoes off before the changing rooms and keep them in your locker. Go barefoot or in clean flip-flops; reception sells non-slip slippers.",
            "Shower with soap and without a swimsuit before the pool and after each sauna round. Swimsuits are required in the pools; full-body swimwear and underwear are not allowed.",
            "No swimsuits in the saunas: sit naked on your sheet or wrapped in it, and stay covered by the sheet outside. Changing rooms are separate for men and women.",
            "No phones in the saunas, and no own food, drinks or bags inside. Keep cash, phones and passports in the safe at reception.",
            "Ages: wellness from 3, under-15s need an adult, ceremonies from 7. Staff may ask for ID. Alcohol is capped at 3 drinks per person per 2 h.",
            "Bring: swimsuits, flip-flops, shower gel and shampoo (in case there are no dispensers), a hair tie, a bank card, and Adam's student card. Cards accepted: Visa, Mastercard, Maestro, Amex, JCB, Diners."
          ],
          "hours": "Sat 19 Dec 2026: sauna world 9:00–22:30, pool 7:00–22:30; no closure announced",
          "files": [
            {
              "title": "File:Praha Liben Malletova 4 Hotel Step.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/30/Praha_Liben_Malletova_4_Hotel_Step.jpg/500px-Praha_Liben_Malletova_4_Hotel_Step.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Praha_Liben_Malletova_4_Hotel_Step.jpg",
              "credit": "JiriMatejicek, CC BY-SA 3.0",
              "caption": "Wellness Hotel Step, home of Infinit Step"
            },
            {
              "title": "File:Libeň, Malletova 4, hotel Step, z Holešovické přeložky.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9b/Libe%C5%88%2C_Malletova_4%2C_hotel_Step%2C_z_Hole%C5%A1ovick%C3%A9_p%C5%99elo%C5%BEky.jpg/500px-Libe%C5%88%2C_Malletova_4%2C_hotel_Step%2C_z_Hole%C5%A1ovick%C3%A9_p%C5%99elo%C5%BEky.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Libe%C5%88,_Malletova_4,_hotel_Step,_z_Hole%C5%A1ovick%C3%A9_p%C5%99elo%C5%BEky.jpg",
              "credit": "ŠJů, CC BY 4.0",
              "caption": "Hotel Step seen from the railway"
            },
            {
              "title": "File:Entrance to Hotel Step, Prague.JPG",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/12/Entrance_to_Hotel_Step%2C_Prague.JPG/500px-Entrance_to_Hotel_Step%2C_Prague.JPG",
              "page": "https://commons.wikimedia.org/wiki/File:Entrance_to_Hotel_Step,_Prague.JPG",
              "credit": "BrokenSphere, CC BY-SA 3.0",
              "caption": "Hotel Step entrance (2004)"
            }
          ]
        },
        {
          "home": true,
          "district": "Praha 1",
          "address": "Masná 1059/5, 110 00 Praha 1 – Staré Město",
          "cat": "Masná (Prague)",
          "photos": "Staré Město Masná",
          "maps": "Residence Masná, Masná 5, Prague",
          "id": "sat-home",
          "time": "17:15",
          "name": "Taxi home: Residence Masná",
          "mode": "taxi",
          "getThere": "From Infinit Step: Bolt/Liftago, ~15–20 min (~6 km), ~200–300 CZK. Backup: walk 5 min to Balabenka, tram 8 to Dlouhá třída (15 min), walk 5 min",
          "summary": "Taxi home (~20 min), then a free evening in the Old Town",
          "todo": [
            "Vegan dinner at Lehká hlava, Boršov 280/2, about a 13-min walk. Open Sat 12:00–23:00; book today on +420 222 220 665.",
            "Old Town Square Christmas market, 5-min walk: stalls until 22:00, with a tree light show on the half hour until 21:30.",
            "Astronomical Clock: the apostles appear every hour until 23:00. Get there 10 min early for a spot.",
            "Quieter option: the Municipal House and Powder Tower lit up, 5-min walk, with Christmas stalls by Palladium on náměstí Republiky."
          ],
          "vegan": "Dinner: Lehká hlava, Boršov 280/2 (vegetarian, with vegan dishes; sister of Maitrea). Mains are about 300 CZK (2026 guide); a vegan svíčková is one listed dish. Ask 'Je to veganské?'. Open Sat 12:00–23:00 (prague.eu). At the market, hot apple punch (horký mošt) is the safe vegan drink; avoid trdelník. If Lehká hlava is full, Maitrea serves until about 22:00.",
          "info": [
            "Order the car in the wellness lobby at ~17:05. Pickup: 'Infinit Step, Malletova 2350/6' (car park at the main entrance). Destination: 'Masná 1059/5, Praha 1'.",
            "Cars can drive into Masná (bus 194 uses the street), so the driver can drop you at the door.",
            "Bolt shows the price before you confirm, and so does Liftago, which uses licensed taxis. Compare both; Advent Saturday evenings can surge.",
            "Tram backup: walk ~5 min to Balabenka, platform C (direction Nádraží Podbaba). Tram 8 to Dlouhá třída takes 15 min, then it's a 5-min walk.",
            "Saturday tram 8 departures from Balabenka: 17:12 and 17:24 (IDOS). Buy a 30-min ticket (36 CZK each) in the PID Lítačka app before boarding.",
            "Listings say keys and the 24-h reception are at Karoliny Světlé 4, not at Masná 5."
          ],
          "price": "Bolt/Liftago ~200–300 CZK per car (estimate); tram 36 CZK per person",
          "hours": "Sat 19 Dec 2026: taxi ~17:15, home ~17:35; Old Town Square market until 22:00",
          "files": [
            {
              "title": "File:Masná 5 (Prague).jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d0/Masn%C3%A1_5_%28Prague%29.jpg/500px-Masn%C3%A1_5_%28Prague%29.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Masn%C3%A1_5_(Prague).jpg",
              "credit": "Ricardalovesmonuments, CC BY-SA 4.0",
              "caption": "Masná 5, the apartment building"
            },
            {
              "title": "File:Praha, Masná.JPG",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/05/Praha%2C_Masn%C3%A1.JPG/500px-Praha%2C_Masn%C3%A1.JPG",
              "page": "https://commons.wikimedia.org/wiki/File:Praha,_Masn%C3%A1.JPG",
              "credit": "Palickap, CC BY-SA 4.0",
              "caption": "Masná street"
            },
            {
              "title": "File:Praha Stare Mesto namesticko Masna Mala Stupartska.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8c/Praha_Stare_Mesto_namesticko_Masna_Mala_Stupartska.jpg/500px-Praha_Stare_Mesto_namesticko_Masna_Mala_Stupartska.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Praha_Stare_Mesto_namesticko_Masna_Mala_Stupartska.jpg",
              "credit": "JiriMatejicek, CC BY-SA 3.0",
              "caption": "Small square at Masná / Malá Štupartská"
            },
            {
              "title": "File:Praha, roh Masné a Rybné.JPG",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/02/Praha%2C_roh_Masn%C3%A9_a_Rybn%C3%A9.JPG/500px-Praha%2C_roh_Masn%C3%A9_a_Rybn%C3%A9.JPG",
              "page": "https://commons.wikimedia.org/wiki/File:Praha,_roh_Masn%C3%A9_a_Rybn%C3%A9.JPG",
              "credit": "Palickap, CC BY-SA 4.0",
              "caption": "Corner of Masná and Rybná"
            }
          ]
        }
      ]
    },
    {
      "date": "2026-12-20",
      "tab": "Sun 20",
      "title": "Vegan market, vintage, Wenceslas Square, Linh",
      "note": "Tram 26 + 17 or a Bolt to Mánes. At 13:45 you split up: Adam to K12, Gal round Wenceslas Square. Meet at the Mucha museum at 15:00.",
      "stops": [
        {
          "id": "sun-veggie",
          "time": "11:00",
          "name": "Veggie Vánoce at Galerie Mánes",
          "address": "Masarykovo nábřeží 250/1, 110 00 Praha 1",
          "district": "Praha 1",
          "lat": 50.0775,
          "lng": 14.41411,
          "mode": "tram",
          "getThere": "From the apartment: walk 5 min to Dlouhá třída, tram 26 (platform B) to Strossmayerovo náměstí (3 min), change to tram 17 (platform C, towards Sídliště Modřany) to Jiráskovo náměstí (11 min), walk 2 min north. ~25 min; IDOS Sun: 10:34 → 10:50. Or Bolt/Liftago ~10–12 min, ~150–250 CZK",
          "summary": "Free all-vegan Christmas market with talks and tastings in Galerie Mánes; lunch here",
          "todo": [
            "Do a quick lap of every stall before buying; everything is vegan, so Adam and Gal can share plates.",
            "Eat early, around 11:00–11:45, before the midday crowd; grab a hot drink to warm up after the trip.",
            "Browse the gift stalls for local plant-based products and charity gifts that support animal shelters.",
            "Catch a talk, food show or tasting from the all-day programme; times aren't published, so check Instagram @veggie_naplavka that morning.",
            "Outside, look at the Šítek water tower with its onion dome next to the 1930s functionalist Mánes building over the river arm."
          ],
          "vegan": "Everything on sale is vegan, so Gal can order anything. No stall list or menus were published by 18 Dec. Expect street-food mains of about 150–250 CZK and hot drinks (mulled wine, punch) of about 70–120 CZK (estimates).",
          "photos": "Mánes Masarykovo nábřeží",
          "cat": "Mánes - Šítkovský mlýn",
          "maps": "Galerie Mánes, Masarykovo nábřeží 250/1, Prague",
          "info": [
            "Sun 20 Dec: 10:00–18:00, indoors; free entry (Eventland lists 0 CZK; the organiser site gives no fee).",
            "Pay at each stall. Some stalls may be cash only, so carry about 500 CZK in cash.",
            "Busy: the organiser has cited ~5,000 visitors a day, and this is the last Sunday before Christmas. Arrive by 11:00 and eat before 12:00.",
            "Other routes: bus 207 Dlouhá třída (B) to Právnická fakulta, then tram 17 to Jiráskovo náměstí (~15 min). Or walk 11 min to Staroměstská and take tram 17 three stops (5 min).",
            "Bring a tote bag for purchases. The Plant-based 2026 conference runs alongside the market the same day.",
            "Next: 3SOME is ~8 min on foot, so leave by 12:20."
          ],
          "hours": "Sun 20 Dec 2026: 10:00–18:00, indoors (organiser site)",
          "files": [
            {
              "title": "File:Galerie Mánes 2.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/05/Galerie_M%C3%A1nes_2.jpg/500px-Galerie_M%C3%A1nes_2.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Galerie_M%C3%A1nes_2.jpg",
              "credit": "VitVit, CC BY-SA 4.0",
              "caption": "Galerie Mánes from Masarykovo nábřeží"
            },
            {
              "title": "File:Večerní Mánes 1.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d5/Ve%C4%8Dern%C3%AD_M%C3%A1nes_1.jpg/500px-Ve%C4%8Dern%C3%AD_M%C3%A1nes_1.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Ve%C4%8Dern%C3%AD_M%C3%A1nes_1.jpg",
              "credit": "VitVit, CC BY-SA 4.0",
              "caption": "Mánes lit up in the evening"
            },
            {
              "title": "File:Prag Mánes-Haus 507.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/86/Prag_M%C3%A1nes-Haus_507.jpg/500px-Prag_M%C3%A1nes-Haus_507.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Prag_M%C3%A1nes-Haus_507.jpg",
              "credit": "GFreihalter, CC BY-SA 3.0",
              "caption": "Mánes entrance with its sign"
            },
            {
              "title": "File:Mánes - Šítkovský mlýn (4).jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/87/M%C3%A1nes_-_%C5%A0%C3%ADtkovsk%C3%BD_ml%C3%BDn_%284%29.jpg/500px-M%C3%A1nes_-_%C5%A0%C3%ADtkovsk%C3%BD_ml%C3%BDn_%284%29.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:M%C3%A1nes_-_%C5%A0%C3%ADtkovsk%C3%BD_ml%C3%BDn_(4).jpg",
              "credit": "Przemek Pietrak, CC BY-SA 3.0",
              "caption": "Mánes over the Vltava with Šítka tower"
            },
            {
              "title": "File:Manes Jan Foltan Maroko Brana Zapadu 01.JPG",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/56/Manes_Jan_Foltan_Maroko_Brana_Zapadu_01.JPG/500px-Manes_Jan_Foltan_Maroko_Brana_Zapadu_01.JPG",
              "page": "https://commons.wikimedia.org/wiki/File:Manes_Jan_Foltan_Maroko_Brana_Zapadu_01.JPG",
              "credit": "svajcr, CC BY-SA 3.0",
              "caption": "Exhibition hall inside Mánes (2012)"
            }
          ]
        },
        {
          "id": "sun-3some",
          "time": "12:30",
          "name": "3SOME Vintage Store",
          "address": "Ostrovní 142/20, 110 00 Praha 1 – Nové Město",
          "district": "Praha 1",
          "lat": 50.08059,
          "lng": 14.41693,
          "mode": "walk",
          "getThere": "From Galerie Mánes: walk 7 min (530 m). Go north along the embankment, then right into Šítkova, left up Vojtěšská, right along V Jirchářích, left on Voršilská and right into Ostrovní.",
          "summary": "Two-floor vintage shop for men and women, sale floor downstairs; Sun 11:00–18:00",
          "todo": [
            "Start on the main floor: curated men's and women's vintage, from premium labels to pre-owned band and artist pieces.",
            "Go downstairs to the sale section: the cheaper place to look, since reviews call the main prices high.",
            "Retro football shirts turn up here. Check the crest and stitching first, because fakes circulate.",
            "Ask whether a Christmas sale is on. Check Instagram @3some.cz that morning for new drops.",
            "Leave by about 13:40 for the split; both walks start east along Ostrovní."
          ],
          "photos": "Ostrovní Prague street",
          "maps": "3SOME Vintage Store, Ostrovní 20, Prague",
          "info": [
            "Sun 20 Dec: 11:00–18:00 per Google and firmy.cz. You're there 12:30–13:45, inside every listed window.",
            "Card: an OSM survey entry (June 2026) says credit and debit cards are accepted. Carry a little CZK as a backup.",
            "Each item is priced separately (no pay-by-kilo). A 2025 review calls the prices 'from another universe'.",
            "Phone +420 731 899 992. Instagram @3some.cz posted up to 18 Dec 2026. The 3some.cz web shop is gone.",
            "Gal to Lucerna (Vodičkova 36), 9 min / 700 m: east on Ostrovní to Národní třída metro, then Purkyňova and Palackého, left on Vodičkova. Entrance is 100 m on the right.",
            "Adam to Václavské nám. 58, 14 min / 1.1 km: walk with Gal to Lucerna, through the passage to Štěpánská, left to the square, then right 200 m uphill.",
            "No tram is faster to either place. If the Lucerna passage is shut, Adam goes up Vodičkova to Wenceslas Square instead and turns right."
          ],
          "cat": "Ostrovní (Prague)",
          "hours": "Sun 20 Dec 2026: 11:00–18:00 (Mon–Sat 12:00–19:00)",
          "files": [
            {
              "title": "File:Praha Nove Mesto Ostrovni 20.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/eb/Praha_Nove_Mesto_Ostrovni_20.jpg/500px-Praha_Nove_Mesto_Ostrovni_20.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Praha_Nove_Mesto_Ostrovni_20.jpg",
              "credit": "JiriMatejicek, CC BY-SA 4.0",
              "caption": "Ostrovní 20, the corner building of 3SOME"
            },
            {
              "title": "File:Ostrovní a Voršilská.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c5/Ostrovn%C3%AD_a_Vor%C5%A1ilsk%C3%A1.jpg/500px-Ostrovn%C3%AD_a_Vor%C5%A1ilsk%C3%A1.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Ostrovn%C3%AD_a_Vor%C5%A1ilsk%C3%A1.jpg",
              "credit": "ŠJů, CC BY-SA 3.0",
              "caption": "Street: corner of Ostrovní and Voršilská"
            },
            {
              "title": "File:Ostrovní, od Pštrossovy k Voršilské.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/63/Ostrovn%C3%AD%2C_od_P%C5%A1trossovy_k_Vor%C5%A1ilsk%C3%A9.jpg/500px-Ostrovn%C3%AD%2C_od_P%C5%A1trossovy_k_Vor%C5%A1ilsk%C3%A9.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Ostrovn%C3%AD,_od_P%C5%A1trossovy_k_Vor%C5%A1ilsk%C3%A9.jpg",
              "credit": "ŠJů, CC BY-SA 3.0",
              "caption": "Street: Ostrovní toward the shop"
            }
          ]
        },
        {
          "id": "sun-k12",
          "time": "13:45",
          "end": "14:45",
          "who": "Adam",
          "name": "K12 – BBQ & Wok & Sushi",
          "address": "Václavské náměstí 804/58 (Dům módy, 1st floor), 110 00 Praha 1 – Nové Město",
          "district": "Praha 1",
          "lat": 50.07984,
          "lng": 14.42899,
          "mode": "walk",
          "getThere": "From 3SOME: walk 14 min (1.1 km) along Vodičkova to Wenceslas Square, then up the square to no. 58 near the Museum end. Or Bolt, ~5 min (price in app)",
          "summary": "Korean BBQ, sushi and wok all-you-can-eat buffet with a grill on every table",
          "price": "All-you-can-eat BBQ + wok + sushi 799 CZK Mon–Thu; Sunday price may be higher; drinks extra",
          "todo": [
            "Go up to the 1st floor of Dům módy: Popeyes is at street level, K12 is upstairs.",
            "Ask the Sunday price at the door before sitting down; the 799 CZK on vouchers is Mon–Thu only.",
            "Take raw beef, pork, chicken, seafood and veg from the buffet and cook them on your table grill. Cook pork and chicken through.",
            "Between grill rounds, try the sushi, sashimi, dim sum and wok dishes. Striploin and 'snowflake' beef are the premium cuts.",
            "Leave by 14:45: the Mucha Museum (Na Příkopě 10) is a 10 min walk down the square."
          ],
          "photos": "Dum mody Vaclavske namesti",
          "maps": "K12 BBQ Wok Sushi, Václavské náměstí 58, Prague",
          "info": [
            "Time limit 1.5 h, but you only have about 45 min to eat before the Mucha Museum.",
            "Drinks are not included.",
            "Not wheelchair accessible. Cards are very likely accepted.",
            "Keep your coat away from the grill: the smoke sticks to wool."
          ],
          "hours": "Sun 20 Dec 2026: probably until midnight; call to confirm",
          "files": [
            {
              "title": "File:Václavské náměstí 58, Krakovská 26, Dům módy.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/17/V%C3%A1clavsk%C3%A9_n%C3%A1m%C4%9Bst%C3%AD_58%2C_Krakovsk%C3%A1_26%2C_D%C5%AFm_m%C3%B3dy.jpg/500px-V%C3%A1clavsk%C3%A9_n%C3%A1m%C4%9Bst%C3%AD_58%2C_Krakovsk%C3%A1_26%2C_D%C5%AFm_m%C3%B3dy.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:V%C3%A1clavsk%C3%A9_n%C3%A1m%C4%9Bst%C3%AD_58,_Krakovsk%C3%A1_26,_D%C5%AFm_m%C3%B3dy.jpg",
              "credit": "ŠJů, CC BY 4.0",
              "caption": "Dům módy, top of Wenceslas Square"
            },
            {
              "title": "File:Popeyes in Prague, Czechia.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c6/Popeyes_in_Prague%2C_Czechia.jpg/500px-Popeyes_in_Prague%2C_Czechia.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Popeyes_in_Prague,_Czechia.jpg",
              "credit": "Jakub CA, CC BY-SA 4.0",
              "caption": "Dům módy corner entrance and relief"
            },
            {
              "title": "File:Praha Nove Mesto Vaclavske namesti 58 relief.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a7/Praha_Nove_Mesto_Vaclavske_namesti_58_relief.jpg/500px-Praha_Nove_Mesto_Vaclavske_namesti_58_relief.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Praha_Nove_Mesto_Vaclavske_namesti_58_relief.jpg",
              "credit": "JiriMatejicek, CC BY-SA 3.0",
              "caption": "Textile relief on the Dům módy facade"
            },
            {
              "title": "File:Praha Vánoce 2018 4.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/af/Praha_V%C3%A1noce_2018_4.jpg/500px-Praha_V%C3%A1noce_2018_4.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Praha_V%C3%A1noce_2018_4.jpg",
              "credit": "Karelj, CC BY-SA 4.0",
              "caption": "Street: upper Wenceslas Square at Christmas"
            }
          ]
        },
        {
          "id": "sun-lucerna",
          "time": "13:45",
          "who": "Gal",
          "name": "Lucerna passage (Palác Lucerna) and Kavárna Lucerna",
          "address": "Vodičkova 704/36, 110 00 Praha 1 – Nové Město",
          "district": "Praha 1",
          "lat": 50.08127,
          "lng": 14.42532,
          "mode": "walk",
          "getThere": "From 3SOME: walk 9 min (700 m) up Vodičkova to the Lucerna entrance at no. 36",
          "summary": "Art Nouveau arcade with David Černý's upside-down horse and a 1st-floor café",
          "todo": [
            "Find David Černý's 'Kůň' (Horse, 1999) under the glass dome: St Wenceslas riding the belly of an upside-down dead horse.",
            "It parodies Myslbek's St Wenceslas statue at the top of Wenceslas Square, a few minutes' walk uphill.",
            "Walk the arcade, built 1907–1921 by Václav Havel's grandfather Vácslav Havel; look up at the dome and the Kino Lucerna stairs.",
            "Kavárna Lucerna is on the 1st floor next to Kino Lucerna. Peek in, or sit down only if you skip a later stop."
          ],
          "photos": "Černý Kůň Lucerna",
          "maps": "Lucerna Palace, Vodičkova 36, Prague",
          "vegan": "Kavárna Lucerna: no confirmed plant milk or vegan cakes. Ask 'Máte ovesné mléko?' (oat milk?). Safe picks: espresso, Americano or tea (~80–100 CZK, estimate). Cakes usually contain butter or egg, so ask 'Je to veganské?'.",
          "info": [
            "Free to walk through, indoors and warm. Exits to Vodičkova, Štěpánská and Wenceslas Square.",
            "Kavárna Lucerna: Sat–Sun 13:00–22:00 (prague.eu Czech page); the English page says daily 10:00–24:00. Both fit.",
            "Lucerna Cafe Bar (since 2024) at the Vodičkova entrance serves brunch until 17:00; ask about vegan options."
          ],
          "cat": "Kůň (David Černý)",
          "wiki": "Lucerna Palace",
          "hours": "Sun 20 Dec 2026: passage open (public walkway); Kavárna Lucerna 13:00–22:00",
          "files": [
            {
              "title": "File:Die Passage des Palác Lucerna mit der Statue „Kůň“ (Das Pferd) von David Černý 03.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/00/Die_Passage_des_Pal%C3%A1c_Lucerna_mit_der_Statue_%E2%80%9EK%C5%AF%C5%88%E2%80%9C_%28Das_Pferd%29_von_David_%C4%8Cern%C3%BD_03.jpg/500px-Die_Passage_des_Pal%C3%A1c_Lucerna_mit_der_Statue_%E2%80%9EK%C5%AF%C5%88%E2%80%9C_%28Das_Pferd%29_von_David_%C4%8Cern%C3%BD_03.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Die_Passage_des_Pal%C3%A1c_Lucerna_mit_der_Statue_%E2%80%9EK%C5%AF%C5%88%E2%80%9C_(Das_Pferd)_von_David_%C4%8Cern%C3%BD_03.jpg",
              "credit": "JensKunstfreund, CC BY-SA 4.0",
              "caption": "Černý's upside-down horse under the dome"
            },
            {
              "title": "File:Prag Lucerna Passage 3.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b5/Prag_Lucerna_Passage_3.jpg/500px-Prag_Lucerna_Passage_3.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Prag_Lucerna_Passage_3.jpg",
              "credit": "Thomas Ledl, CC BY-SA 4.0",
              "caption": "Lucerna passage with Kino Lucerna stairs"
            },
            {
              "title": "File:David Cerny Upside Down Dead Horse Prague 26.06.2015 9951.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bf/David_Cerny_Upside_Down_Dead_Horse_Prague_26.06.2015_9951.jpg/500px-David_Cerny_Upside_Down_Dead_Horse_Prague_26.06.2015_9951.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:David_Cerny_Upside_Down_Dead_Horse_Prague_26.06.2015_9951.jpg",
              "credit": "Patrick H. Lauke, CC BY-SA 4.0",
              "caption": "The horse and the glass dome"
            },
            {
              "title": "File:Pasáž Lucerna, ke Štěpánské.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/20/Pas%C3%A1%C5%BE_Lucerna%2C_ke_%C5%A0t%C4%9Bp%C3%A1nsk%C3%A9.jpg/500px-Pas%C3%A1%C5%BE_Lucerna%2C_ke_%C5%A0t%C4%9Bp%C3%A1nsk%C3%A9.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Pas%C3%A1%C5%BE_Lucerna,_ke_%C5%A0t%C4%9Bp%C3%A1nsk%C3%A9.jpg",
              "credit": "ŠJů, CC BY-SA 3.0",
              "caption": "Shops in the Lucerna passage"
            },
            {
              "title": "File:Lucerna, Vodičkova 36, 110 00 Prague 1, Czechia.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9c/Lucerna%2C_Vodi%C4%8Dkova_36%2C_110_00_Prague_1%2C_Czechia.jpg/500px-Lucerna%2C_Vodi%C4%8Dkova_36%2C_110_00_Prague_1%2C_Czechia.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Lucerna,_Vodi%C4%8Dkova_36,_110_00_Prague_1,_Czechia.jpg",
              "credit": "Kai Kemmann, CC BY-SA 4.0",
              "caption": "Lucerna palace from Vodičkova"
            }
          ]
        },
        {
          "id": "sun-suvenyr",
          "time": "14:10",
          "who": "Gal",
          "name": "Suvenýr",
          "address": "Pasáž U Stýblů, Václavské náměstí 785/28, 110 00 Praha 1 – Nové Město",
          "district": "Praha 1",
          "lat": 50.0826,
          "lng": 14.42534,
          "mode": "walk",
          "getThere": "From Lucerna: walk 3 min (200 m) towards Můstek to the U Stýblů passage at Václavské náměstí 28",
          "summary": "Small shop of iconic Czech design gifts in Pasáž U Stýblů",
          "todo": [
            "Easy, light gifts: SPK's Prague postcard collages and super-size Prague magnets (metro, Lucerna, Franciscan Garden).",
            "Hand-printed frottage T-shirts with Prague's coat of arms, and 'VLTAVA' sweatshirts, on organic Stanley/Stella cotton.",
            "Céčka (classic Czech plastic C-links) in Czech-flag or Christmas colour packs, and Mikov 'Rybička' fish pocket knives.",
            "Art pieces: Jakub Matuška giclée prints, Dan Peterka screenprints, glass cobblestones made with the Zeitgeist studio."
          ],
          "photos": "Pasáž U Stýblů",
          "maps": "Suvenýr, Pasáž U Stýblů, Václavské náměstí 28, Prague",
          "info": [
            "Check hours on Instagram @suvenyrstand or call +420 725 517 698 before going.",
            "The 20% discount is for Prague residents only. Prices aren't online.",
            "A 'Rybička' pocket knife must go in checked luggage, not hand luggage."
          ],
          "hours": "Sun 20 Dec 2026: probably 11:00–18:00 (no hours online)",
          "files": [
            {
              "title": "File:U Stýblů passage, Prague.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/54/U_St%C3%BDbl%C5%AF_passage%2C_Prague.jpg/500px-U_St%C3%BDbl%C5%AF_passage%2C_Prague.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:U_St%C3%BDbl%C5%AF_passage,_Prague.jpg",
              "credit": "Janjhorak, CC BY-SA 4.0",
              "caption": "Pasáž U Stýblů rotunda and glass roof"
            },
            {
              "title": "File:107 Pasáž U Stýblů, a la plaça de Venceslau.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/be/107_Pas%C3%A1%C5%BE_U_St%C3%BDbl%C5%AF%2C_a_la_pla%C3%A7a_de_Venceslau.jpg/500px-107_Pas%C3%A1%C5%BE_U_St%C3%BDbl%C5%AF%2C_a_la_pla%C3%A7a_de_Venceslau.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:107_Pas%C3%A1%C5%BE_U_St%C3%BDbl%C5%AF,_a_la_pla%C3%A7a_de_Venceslau.jpg",
              "credit": "Enfo, CC BY-SA 3.0",
              "caption": "Pasáž U Stýblů entrance sign"
            },
            {
              "title": "File:Bývalé kino Alfa, Praha Václavské nám.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8c/B%C3%BDval%C3%A9_kino_Alfa%2C_Praha_V%C3%A1clavsk%C3%A9_n%C3%A1m.jpg/500px-B%C3%BDval%C3%A9_kino_Alfa%2C_Praha_V%C3%A1clavsk%C3%A9_n%C3%A1m.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:B%C3%BDval%C3%A9_kino_Alfa,_Praha_V%C3%A1clavsk%C3%A9_n%C3%A1m.jpg",
              "credit": "J.Broukal, CC BY-SA 4.0",
              "caption": "Former Kino Alfa inside the passage"
            },
            {
              "title": "File:Praha, Nové město, Palác U Stýblů 01.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b9/Praha%2C_Nov%C3%A9_m%C4%9Bsto%2C_Pal%C3%A1c_U_St%C3%BDbl%C5%AF_01.jpg/500px-Praha%2C_Nov%C3%A9_m%C4%9Bsto%2C_Pal%C3%A1c_U_St%C3%BDbl%C5%AF_01.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Praha,_Nov%C3%A9_m%C4%9Bsto,_Pal%C3%A1c_U_St%C3%BDbl%C5%AF_01.jpg",
              "credit": "Aktron, CC BY-SA 4.0",
              "caption": "Back part of the passage, glass roof"
            },
            {
              "title": "File:Jiná obytná stavba Palác Alfa (Nové Město), Praha 1, Václavské nám. 785, Nové Město.JPG",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/33/Jin%C3%A1_obytn%C3%A1_stavba_Pal%C3%A1c_Alfa_%28Nov%C3%A9_M%C4%9Bsto%29%2C_Praha_1%2C_V%C3%A1clavsk%C3%A9_n%C3%A1m._785%2C_Nov%C3%A9_M%C4%9Bsto.JPG/500px-Jin%C3%A1_obytn%C3%A1_stavba_Pal%C3%A1c_Alfa_%28Nov%C3%A9_M%C4%9Bsto%29%2C_Praha_1%2C_V%C3%A1clavsk%C3%A9_n%C3%A1m._785%2C_Nov%C3%A9_M%C4%9Bsto.JPG",
              "page": "https://commons.wikimedia.org/wiki/File:Jin%C3%A1_obytn%C3%A1_stavba_Pal%C3%A1c_Alfa_(Nov%C3%A9_M%C4%9Bsto),_Praha_1,_V%C3%A1clavsk%C3%A9_n%C3%A1m._785,_Nov%C3%A9_M%C4%9Bsto.JPG",
              "credit": "Michal Kmínek, CC BY-SA 3.0",
              "caption": "Palác U Stýblů on Wenceslas Square"
            }
          ]
        },
        {
          "id": "sun-luxor",
          "time": "14:35",
          "who": "Gal",
          "name": "Palác knih Luxor",
          "address": "Václavské náměstí 41, 110 00 Praha 1 – Nové Město",
          "district": "Praha 1",
          "lat": 50.08142,
          "lng": 14.42806,
          "mode": "walk",
          "getThere": "From Suvenýr: cross Wenceslas Square to the east side and walk up to no. 41, ~5 min (300 m)",
          "summary": "Prague's biggest bookshop, four floors, with an English-language section",
          "todo": [
            "Ask for the foreign-language department ('cizojazyčné knihy'), where the English books are. An older guide says downstairs, so ask staff.",
            "Look for English editions of Prague authors (Hrabal, Čapek, Kafka) as souvenirs.",
            "Browse maps and travel guides, games and stationery; there's also a Pokémon shop-in-shop.",
            "Leave by 14:50: the Mucha Museum (Na Příkopě 10) is ~8 min down the square."
          ],
          "photos": "Palác knih Luxor",
          "maps": "Palác knih Luxor, Václavské náměstí 41, Prague",
          "vegan": "Speciality-coffee café on the 1st floor: ask 'Máte ovesné mléko?' (oat milk?).",
          "info": [
            "Card payment, step-free access, Wi-Fi; four floors.",
            "Foreign-language department phone: +420 296 110 368; main line +420 296 110 351."
          ],
          "cat": "Palác Luxor",
          "hours": "Sun 20 Dec 2026: 9:00–21:00 (regular hours; no Christmas change until 24 Dec)",
          "optional": true,
          "files": [
            {
              "title": "File:Praha Nove Mesto Vaclavske namesti 41 Luxor.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a6/Praha_Nove_Mesto_Vaclavske_namesti_41_Luxor.jpg/500px-Praha_Nove_Mesto_Vaclavske_namesti_41_Luxor.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Praha_Nove_Mesto_Vaclavske_namesti_41_Luxor.jpg",
              "credit": "JiriMatejicek, CC BY-SA 3.0",
              "caption": "Palác knih Luxor entrance"
            },
            {
              "title": "File:Prague 2018 037.JPG",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/35/Prague_2018_037.JPG/500px-Prague_2018_037.JPG",
              "page": "https://commons.wikimedia.org/wiki/File:Prague_2018_037.JPG",
              "credit": "Piotrus, CC BY-SA 4.0",
              "caption": "Inside the Luxor bookshop"
            },
            {
              "title": "File:Palác Luxor 01.JPG",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/Pal%C3%A1c_Luxor_01.JPG/500px-Pal%C3%A1c_Luxor_01.JPG",
              "page": "https://commons.wikimedia.org/wiki/File:Pal%C3%A1c_Luxor_01.JPG",
              "credit": "VitVit, CC BY-SA 3.0",
              "caption": "Luxor entrance and neon sign"
            },
            {
              "title": "File:Palác Luxor 04.JPG",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/33/Pal%C3%A1c_Luxor_04.JPG/500px-Pal%C3%A1c_Luxor_04.JPG",
              "page": "https://commons.wikimedia.org/wiki/File:Pal%C3%A1c_Luxor_04.JPG",
              "credit": "VitVit, CC BY-SA 3.0",
              "caption": "Luxor building on Wenceslas Square"
            }
          ]
        },
        {
          "id": "sun-mucha",
          "time": "15:00",
          "name": "Mucha Foundation Art Museum (Savarin Palace)",
          "address": "Palác Savarin, Na Příkopě 852/10, 110 00 Praha 1",
          "district": "Praha 1",
          "lat": 50.08491,
          "lng": 14.42496,
          "mode": "walk",
          "getThere": "Adam from K12: walk 10 min down Wenceslas Square to Můstek, turn right into Na Příkopě; No. 10 is about 100 m on the right. Gal from Luxor: the same route, 7 min",
          "summary": "Official Mucha Foundation museum in Savarin Palace: posters, paintings, Slav Epic; ~1 h",
          "price": "Adult 350 CZK, student 250 CZK, senior 65+ 250 CZK, children 0–10 free",
          "todo": [
            "Start with 'Mucha & His Homeland', then the Paris posters for Sarah Bernhardt in the 'Le style Mucha' & Art Nouveau section.",
            "In 'Mucha the Visionary', look for the paintings, pastels and photographs from the Mucha family collection, some never shown in public before.",
            "End with The Slav Epic section, told through immersive digital projections. The 20 huge original canvases are not here.",
            "Notice the gallery spaces: architect Eva Jiřičná designed them inside the restored Baroque Savarin (Sylva-Taroucca) Palace."
          ],
          "photos": "Palác Sylva-Taroucca",
          "cat": "Palác Sylva-Taroucca",
          "wiki": "Alphonse Mucha",
          "maps": "Mucha Foundation Art Museum, Na Příkopě 10, Prague",
          "info": [
            "This is where Adam and Gal meet again: at the Na Příkopě 10 entrance",
            "About 80 works: original paintings and lithographs, plus facsimiles of drawings; labels in English and Czech",
            "Allow about 1 hour (estimate; the museum doesn't state a visit length)",
            "Student 250 CZK: Adam should bring his Bar-Ilan card and passport. The museum doesn't say whether foreign cards are accepted",
            "A public lift is available: ask at reception",
            "Not the same as the older 'Mucha Museum' at Panská 7 (mucha.cz, 300 CZK), 4 min away. Don't buy tickets for the wrong one",
            "Cloakroom and card payment not confirmed: carry some CZK"
          ],
          "hours": "Sun 20 Dec 2026: 10:00–18:00 (open daily; closed only 24 Dec)",
          "files": [
            {
              "title": "File:Palác Savarin průčelí.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/08/Pal%C3%A1c_Savarin_pr%C5%AF%C4%8Del%C3%AD.jpg/500px-Pal%C3%A1c_Savarin_pr%C5%AF%C4%8Del%C3%AD.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Pal%C3%A1c_Savarin_pr%C5%AF%C4%8Del%C3%AD.jpg",
              "credit": "Crestyl, CC BY-SA 4.0",
              "caption": "Savarin Palace facade on Na Příkopě"
            },
            {
              "title": "File:Vstupní schodiště.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/16/Vstupn%C3%AD_schodi%C5%A1t%C4%9B.jpg/500px-Vstupn%C3%AD_schodi%C5%A1t%C4%9B.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Vstupn%C3%AD_schodi%C5%A1t%C4%9B.jpg",
              "credit": "Ondrejmic, CC BY-SA 4.0",
              "caption": "Baroque entrance staircase"
            },
            {
              "title": "File:Hlavní sál paláce po rekonstrukci v roce 2024.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6e/Hlavn%C3%AD_s%C3%A1l_pal%C3%A1ce_po_rekonstrukci_v_roce_2024.jpg/500px-Hlavn%C3%AD_s%C3%A1l_pal%C3%A1ce_po_rekonstrukci_v_roce_2024.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Hlavn%C3%AD_s%C3%A1l_pal%C3%A1ce_po_rekonstrukci_v_roce_2024.jpg",
              "credit": "Ondrejmic, CC BY-SA 4.0",
              "caption": "Main hall after the 2024 restoration"
            },
            {
              "title": "File:Palác Savarin první nádvoří.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7b/Pal%C3%A1c_Savarin_prvn%C3%AD_n%C3%A1dvo%C5%99%C3%AD.jpg/500px-Pal%C3%A1c_Savarin_prvn%C3%AD_n%C3%A1dvo%C5%99%C3%AD.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Pal%C3%A1c_Savarin_prvn%C3%AD_n%C3%A1dvo%C5%99%C3%AD.jpg",
              "credit": "Crestyl, CC BY-SA 4.0",
              "caption": "Savarin's first courtyard"
            },
            {
              "title": "File:Palác Savarin průhled skrze nádvoří.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cb/Pal%C3%A1c_Savarin_pr%C5%AFhled_skrze_n%C3%A1dvo%C5%99%C3%AD.jpg/500px-Pal%C3%A1c_Savarin_pr%C5%AFhled_skrze_n%C3%A1dvo%C5%99%C3%AD.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Pal%C3%A1c_Savarin_pr%C5%AFhled_skrze_n%C3%A1dvo%C5%99%C3%AD.jpg",
              "credit": "Crestyl, CC BY-SA 4.0",
              "caption": "View through the Savarin courtyards"
            }
          ]
        },
        {
          "id": "sun-skate",
          "time": "16:30",
          "name": "Ice skating at Kluziště Václavák (Wenceslas Square rink)",
          "address": "Václavské náměstí (lower square, near Jindřišská), 110 00 Praha 1",
          "district": "Praha 1",
          "lat": 50.08275,
          "lng": 14.4255,
          "mode": "walk",
          "getThere": "From the Mucha museum: walk 5 min back along Na Příkopě to Můstek, then up the centre of Wenceslas Square; the rink is just before the Jindřišská tram crossing",
          "summary": "Outdoor rink on lower Wenceslas Square; 15:45–18:00 session, 200 CZK + 150 CZK skates",
          "todo": [
            "Skate the 15:45–18:00 session: from 16:30 you get about 75 min on the ice before resurfacing at 18:00.",
            "Rent skates at the on-site counter (150 CZK). Helmets and beginner skating frames (hrazdička) cost 50 CZK each if either of you is unsteady.",
            "Take a locker box (šatní box, 50 CZK) for shoes and bags, then step onto real ice in the middle of the square.",
            "After dark the ice is lit with coloured lights, with the National Museum at the top of the square.",
            "Come off at 17:45; the Christmas market stalls for hot drinks are steps away on the lower square."
          ],
          "photos": "Wenceslas Square Christmas",
          "maps": "Kluziště Václavák, Václavské náměstí, Praha 1",
          "info": [
            "Ice resurfacing breaks: 12:00–12:30, 15:00–15:45, 18:00–18:30",
            "Entry 200 CZK and skate rental 150 CZK, each for 2 hours; no student rate (children under 15 pay 100 CZK)",
            "Prices are also shown in euros (8 € entry, 6 € rental); pay in CZK to be safe",
            "The operator says you don't need cash: cards are fine. A rental deposit isn't published; bring a passport or ID just in case",
            "Rental sizes usually EU 25/26–48 (classic plastic skates at this rink)",
            "Outdoor real ice, season 28 Nov 2026 – 14 Feb 2027. Wear gloves and warm layers; no official glove rule found",
            "Rain or thaw could close the ice: call +420 792 755 456 on the day if the weather turns"
          ],
          "cat": "Wenceslas Square",
          "wiki": "Wenceslas Square",
          "price": "Entry 200 CZK, skate rental 150 CZK (each valid 2 h); no student price",
          "hours": "Sun 20 Dec 2026: 9:00–22:00 in sessions 9:00–12:00, 12:30–15:00, 15:45–18:00, 18:30–22:00 (ice resurfacing between)",
          "files": [
            {
              "title": "File:Můstek strom 2022 1.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3c/M%C5%AFstek_strom_2022_1.jpg/500px-M%C5%AFstek_strom_2022_1.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:M%C5%AFstek_strom_2022_1.jpg",
              "credit": "Karelj, CC BY-SA 4.0",
              "caption": "Street: lower Wenceslas Sq. tree, Christmas 2022"
            },
            {
              "title": "File:Václavské náměstí Můstek vánoční trhy 3.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0d/V%C3%A1clavsk%C3%A9_n%C3%A1m%C4%9Bst%C3%AD_M%C5%AFstek_v%C3%A1no%C4%8Dn%C3%AD_trhy_3.jpg/500px-V%C3%A1clavsk%C3%A9_n%C3%A1m%C4%9Bst%C3%AD_M%C5%AFstek_v%C3%A1no%C4%8Dn%C3%AD_trhy_3.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:V%C3%A1clavsk%C3%A9_n%C3%A1m%C4%9Bst%C3%AD_M%C5%AFstek_v%C3%A1no%C4%8Dn%C3%AD_trhy_3.jpg",
              "credit": "VitVit, CC BY-SA 4.0",
              "caption": "Street: lower Wenceslas Square at Christmas"
            },
            {
              "title": "File:Vánoce Praha Vaclavak 2021 2.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a4/V%C3%A1noce_Praha_Vaclavak_2021_2.jpg/500px-V%C3%A1noce_Praha_Vaclavak_2021_2.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:V%C3%A1noce_Praha_Vaclavak_2021_2.jpg",
              "credit": "Karelj, CC BY-SA 4.0",
              "caption": "Street: Christmas lights on Wenceslas Square"
            },
            {
              "title": "File:17.12.23 Prague 132 (53409463789).jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/18/17.12.23_Prague_132_%2853409463789%29.jpg/500px-17.12.23_Prague_132_%2853409463789%29.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:17.12.23_Prague_132_(53409463789).jpg",
              "credit": "Donald Judge, CC BY 2.0",
              "caption": "Street: Christmas crowds on Wenceslas Square"
            }
          ]
        },
        {
          "id": "sun-market",
          "time": "17:45",
          "name": "Wenceslas Square Christmas market",
          "address": "Václavské náměstí (lower part, by Můstek), 110 00 Praha 1",
          "district": "Praha 1",
          "lat": 50.0835,
          "lng": 14.4253,
          "mode": "walk",
          "getThere": "From the Wenceslas Square ice rink: walk 1–2 min across the lower square to the stalls.",
          "summary": "Hot drinks at the lower-square Christmas stalls, live music until 18:00",
          "todo": [
            "Warm up with a hot drink: svařák (mulled wine), punč, or horký mošt (hot apple juice).",
            "Catch the end of the stage programme: live performances run Thu–Sun 16:00–18:00.",
            "Stroll the stalls down to Můstek for Christmas decorations and small gifts.",
            "Snacks for Adam: lokše, bramboráky, grilled oštiepok cheese or a Czech sausage (about 160 CZK).",
            "Leave by 18:40 for the 18:45 taxi to Linh."
          ],
          "vegan": "Gal: the safe pick is horký mošt / hot apple juice (about 70–100 CZK); ask \"Je to veganské?\" in case honey has been added. Svařák (about 100 CZK) is wine, sugar and spices; Gal can have it, but there's no way to check whether the wine itself is vegan. Punč recipes vary by stall (fruit tea plus spirit, sometimes honey), so ask first. Skip hot chocolate (made with milk), medovina (honey wine), trdelník, lokše (butter or goose fat), bramboráky (egg), lívanečky and chocolate strawberries. Dinner at Linh is at 19:00, so a drink is enough here.",
          "photos": "Wenceslas Square Christmas market",
          "maps": "Wenceslas Square Christmas Market, Václavské náměstí, Prague",
          "info": [
            "Free entry, open daily 10:00–22:00; the stalls are on the lower square by Můstek metro (lines A and B).",
            "Most stalls take cards, but carry some CZK cash. The organiser says there's an ATM on site.",
            "Prices checked by the press in Dec 2025: mulled wine 100 CZK, punch 100 CZK, sausage 160 CZK. Likely similar in 2026.",
            "This isn't Prague 1's 'Václavské Vánoce' market, which moved to the park behind the Old Town Hall in 2026.",
            "Evenings are crowded: keep bags zipped and in front of you."
          ],
          "wiki": "Wenceslas Square",
          "price": "Free entry. Mulled wine or punch about 100 CZK, hot apple about 70–100 CZK (estimates)",
          "hours": "Sun 20 Dec 2026: 10:00–22:00; live music on stage 16:00–18:00 (Thu–Sun)",
          "files": [
            {
              "title": "File:Christmas market Prague 2024.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d8/Christmas_market_Prague_2024.jpg/500px-Christmas_market_Prague_2024.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Christmas_market_Prague_2024.jpg",
              "credit": "Helena Melezínková, CC BY-SA 4.0",
              "caption": "Christmas tree and stalls, lower square"
            },
            {
              "title": "File:Vánoční trhy v 2023, Václavské náměstí, Praha (01).jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/20/V%C3%A1no%C4%8Dn%C3%AD_trhy_v_2023%2C_V%C3%A1clavsk%C3%A9_n%C3%A1m%C4%9Bst%C3%AD%2C_Praha_%2801%29.jpg/500px-V%C3%A1no%C4%8Dn%C3%AD_trhy_v_2023%2C_V%C3%A1clavsk%C3%A9_n%C3%A1m%C4%9Bst%C3%AD%2C_Praha_%2801%29.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:V%C3%A1no%C4%8Dn%C3%AD_trhy_v_2023,_V%C3%A1clavsk%C3%A9_n%C3%A1m%C4%9Bst%C3%AD,_Praha_(01).jpg",
              "credit": "Anaj7, CC BY-SA 4.0",
              "caption": "Christmas market crowds, 2023"
            },
            {
              "title": "File:Václavské náměstí Můstek vánoční trhy 2.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d2/V%C3%A1clavsk%C3%A9_n%C3%A1m%C4%9Bst%C3%AD_M%C5%AFstek_v%C3%A1no%C4%8Dn%C3%AD_trhy_2.jpg/500px-V%C3%A1clavsk%C3%A9_n%C3%A1m%C4%9Bst%C3%AD_M%C5%AFstek_v%C3%A1no%C4%8Dn%C3%AD_trhy_2.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:V%C3%A1clavsk%C3%A9_n%C3%A1m%C4%9Bst%C3%AD_M%C5%AFstek_v%C3%A1no%C4%8Dn%C3%AD_trhy_2.jpg",
              "credit": "VitVit, CC BY-SA 4.0",
              "caption": "Market stalls at Můstek"
            },
            {
              "title": "File:17.12.23 Prague 124 (53409463314).jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/40/17.12.23_Prague_124_%2853409463314%29.jpg/500px-17.12.23_Prague_124_%2853409463314%29.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:17.12.23_Prague_124_(53409463314).jpg",
              "credit": "Donald Judge, CC BY 2.0",
              "caption": "Hot punch and mead stall"
            },
            {
              "title": "File:17.12.23 Prague 118 (53409304243).jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/78/17.12.23_Prague_118_%2853409304243%29.jpg/500px-17.12.23_Prague_118_%2853409304243%29.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:17.12.23_Prague_118_(53409304243).jpg",
              "credit": "Donald Judge, CC BY 2.0",
              "caption": "Grill stall at the market"
            }
          ]
        },
        {
          "id": "sun-linh",
          "time": "19:00",
          "name": "Linh – Not Just A Restaurant",
          "address": "Mánesova 1091/7, 120 00 Praha 2 – Vinohrady",
          "district": "Praha 2",
          "lat": 50.07937,
          "lng": 14.4354,
          "mode": "taxi",
          "booking": "book-linh",
          "getThere": "From Wenceslas Square: Bolt/Liftago ~8–10 min, ~150–250 CZK (set the pickup on Jindřišská by the square). Or metro A Můstek → Muzeum (1 stop), then walk ~6 min to Mánesova; ~12 min door to door.",
          "summary": "Fully vegan Vietnamese dinner in Vinohrady: phở, bún, claypots and bao",
          "todo": [
            "Classic pick: phở (245 CZK) with quẩy dough sticks (65 CZK for 2) to dip, or spicy bún Huế (285 CZK).",
            "House 'meats': Little Crunch vegan pork belly with rice (265 CZK) or Grandma's Claypot (305 CZK).",
            "Share a starter: Baby Bao (145 CZK), summer rolls (145 CZK) or tofu fries (125 CZK).",
            "Very hungry? The Viet Family Cozy Meal for two (950 CZK) or the hot pot for two (950 CZK).",
            "Dessert: mochi (65 CZK each), tiramisu cup (115 CZK) or mango sticky rice (195 CZK)."
          ],
          "vegan": "Everything is vegan (the official site describes it as a vegan restaurant), so Gal can order anything. The menu has allergen icons for soy, gluten, nuts and sesame. Good picks: phở 245 CZK, bún chả 245 CZK, Little Crunch 265 CZK, baby bao 145 CZK, iced teas 115–145 CZK, Limonana lemonade 98 CZK.",
          "photos": "Mánesova Vinohrady",
          "maps": "Linh - Not Just A Restaurant, Mánesova 7, Praha 2",
          "info": [
            "Open Sun 11:11–22:22. The official hours are Tue 14:14–22:22 and Wed–Mon 11:11–22:22, so it's open on Mondays too.",
            "Takes cash and cards. A 10% tip is usual in Prague.",
            "No beer or wine on the online menu: drinks are teas, lemonades, smoothies and coffee (espresso from 55 CZK).",
            "The menu runs to 28 pages, so it helps to look at the 'Menu' page on thelinh.cz before you go.",
            "Also signed as 'Linh's Vegan Corner', the old name, on Google Maps and HappyCow."
          ],
          "price": "Mains 225–305 CZK, drinks 98–165 CZK; about 400 CZK per person with a drink",
          "hours": "Sun 20 Dec 2026: 11:11–22:22",
          "files": [
            {
              "title": "File:Čp. 1091, Mánesova 7, Balbínova 25, Praha 2, Vinohrady (20210915).jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c1/%C4%8Cp._1091%2C_M%C3%A1nesova_7%2C_Balb%C3%ADnova_25%2C_Praha_2%2C_Vinohrady_%2820210915%29.jpg/500px-%C4%8Cp._1091%2C_M%C3%A1nesova_7%2C_Balb%C3%ADnova_25%2C_Praha_2%2C_Vinohrady_%2820210915%29.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:%C4%8Cp._1091,_M%C3%A1nesova_7,_Balb%C3%ADnova_25,_Praha_2,_Vinohrady_(20210915).jpg",
              "credit": "MONUDET, CC BY-SA 2.0",
              "caption": "Door ornament on Mánesova 7, Linh's building"
            },
            {
              "title": "File:Praha, Mánesova (1).jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a6/Praha%2C_M%C3%A1nesova_%281%29.jpg/500px-Praha%2C_M%C3%A1nesova_%281%29.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Praha,_M%C3%A1nesova_(1).jpg",
              "credit": "Palickap, CC BY-SA 4.0",
              "caption": "Street: Mánesova by Balbínova, outside Linh"
            },
            {
              "title": "File:Praha, Mánesova (2).jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/71/Praha%2C_M%C3%A1nesova_%282%29.jpg/500px-Praha%2C_M%C3%A1nesova_%282%29.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Praha,_M%C3%A1nesova_(2).jpg",
              "credit": "Palickap, CC BY-SA 4.0",
              "caption": "Street: Mánesova, the block with Linh"
            }
          ]
        }
      ]
    },
    {
      "date": "2026-12-21",
      "tab": "Mon 21",
      "title": "Jewish Quarter, then vintage & antiques near home",
      "note": "Buy 2 adult Jewish Museum tickets online by Sunday night (the Old-New sells none). Shops after lunch are all near the apartment; bring cash.",
      "stops": [
        {
          "id": "mon-oldnew",
          "time": "09:30",
          "name": "Old-New Synagogue",
          "address": "Červená, 110 00 Praha 1 (Josefov), opposite the Jewish Town Hall",
          "district": "Praha 1",
          "lat": 50.08997,
          "lng": 14.41852,
          "mode": "walk",
          "getThere": "From the apartment (Masná 5): walk 6 min (about 470 m) west to Široká, then up Pařížská to Červená. Via the Visitor Centre (Maiselova 15): 7 min.",
          "summary": "Europe's oldest active synagogue (c. 1270), Golem legend. Mon 9:00–17:00.",
          "todo": [
            "Look up at the Gothic double nave: six bays with unusual five-ribbed vaults, built around 1270 by masons from the royal workshop.",
            "Before entering the hall, see the tympanum over the portal: twelve vines and grape clusters, read as the twelve tribes of Israel.",
            "Find the red banner of Prague's Jews (Star of David, Jewish hat), granted by Ferdinand III for helping defend Prague in the Thirty Years' War.",
            "Look for the Maharal's (Rabbi Loew's) seat, and the small wall openings through which women followed the service.",
            "Outside, spot the iron rungs up to the attic where legend says the Golem lies; the attic is closed to visitors."
          ],
          "photos": "Old-New Synagogue Prague",
          "wiki": "Old New Synagogue",
          "maps": "Old New Synagogue, Červená, 110 00 Josefov, Prague",
          "info": [
            "Mon 21 Dec: 9:00–17:00. Pinkas, the cemetery, Spanish and Maisel: 9:00–16:30, entry guaranteed until 16:00.",
            "One 'Prague Jewish Town' ticket, 600 CZK per adult (1,200 CZK for two), covers the Old-New, Pinkas + cemetery, Spanish and Maisel; each site once.",
            "No ticket desk at the Old-New. Buy online, or at the Visitor Centre, Maiselova 15 (from 9:00, 1 min away). Desks also at Pinkas, Spanish, Maisel, Klausen.",
            "Online tickets are non-refundable: double-check the date is Mon 21 Dec and the type is adult for both of you.",
            "Men cover their heads: kippahs are offered at the door, or bring your own.",
            "Security check at entry. No bags over 30 L, no luggage storage, no food or drinks (not even takeaway coffee).",
            "Nine steps down into the vestibule; not step-free.",
            "Personal photos are fine without flash, tripod or selfie stick.",
            "Optional Hebrew audio guide, 290 CZK, at the Visitor Centre or the Pinkas entrance."
          ],
          "cat": "Old New Synagogue",
          "price": "Adult 600 CZK ('Prague Jewish Town' ticket, all sites); students under 26 400 CZK; Adam pays adult",
          "hours": "Mon 21 Dec 2026: 9:00–17:00 (other Jewish Museum sites 9:00–16:30; ticket sales end 16:00)",
          "booking": "book-jewish",
          "files": [
            {
              "title": "File:Old New Synagogue 01(js).jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/87/Old_New_Synagogue_01%28js%29.jpg/500px-Old_New_Synagogue_01%28js%29.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Old_New_Synagogue_01(js).jpg",
              "credit": "Jerzy Strzelecki, CC BY-SA 3.0",
              "caption": "Old-New Synagogue's brick gable by the Jewish Town Hall"
            },
            {
              "title": "File:Altneusynagoge Prag 1.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4a/Altneusynagoge_Prag_1.jpg/500px-Altneusynagoge_Prag_1.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Altneusynagoge_Prag_1.jpg",
              "credit": "Edelmauswaldgeist, CC BY-SA 4.0",
              "caption": "Gothic double nave with the bimah's iron grille"
            },
            {
              "title": "File:Interior of the Old New Synagogue in Prague.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/67/Interior_of_the_Old_New_Synagogue_in_Prague.jpg/500px-Interior_of_the_Old_New_Synagogue_in_Prague.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Interior_of_the_Old_New_Synagogue_in_Prague.jpg",
              "credit": "Mattsjc, CC BY-SA 4.0",
              "caption": "Interior: chandeliers, bimah grille and Torah ark"
            },
            {
              "title": "File:Old-New Synagogue, Prague, built around 1270 (5) (26185296625).jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7d/Old-New_Synagogue%2C_Prague%2C_built_around_1270_%285%29_%2826185296625%29.jpg/500px-Old-New_Synagogue%2C_Prague%2C_built_around_1270_%285%29_%2826185296625%29.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Old-New_Synagogue,_Prague,_built_around_1270_(5)_(26185296625).jpg",
              "credit": "Richard Mortel, CC BY 2.0",
              "caption": "Embroidered Torah ark curtain on the east wall"
            },
            {
              "title": "File:Old-New Synagogue, Prague, built around 1270 (4) (25912528260).jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e5/Old-New_Synagogue%2C_Prague%2C_built_around_1270_%284%29_%2825912528260%29.jpg/500px-Old-New_Synagogue%2C_Prague%2C_built_around_1270_%284%29_%2825912528260%29.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Old-New_Synagogue,_Prague,_built_around_1270_(4)_(25912528260).jpg",
              "credit": "Richard Mortel, CC BY 2.0",
              "caption": "Carved vine tympanum over the entrance portal"
            }
          ]
        },
        {
          "id": "mon-pinkas",
          "time": "10:15",
          "name": "Pinkas Synagogue",
          "address": "Široká 23/3, 110 00 Praha 1 (Josefov)",
          "district": "Praha 1",
          "lat": 50.08906,
          "lng": 14.41738,
          "mode": "walk",
          "getThere": "From the Old-New Synagogue: walk 3 min, south on Maiselova, then right into Široká; the gate is at Široká 3",
          "summary": "Shoah memorial: ~80,000 names on the walls; Terezín children's drawings upstairs",
          "todo": [
            "Walk the main hall: about 80,000 names of Jews from Bohemia and Moravia, grouped by home town, each with birth and death or deportation dates.",
            "Look at the sides of the Holy Ark, which list the ghettos and death camps. A digital kiosk lets you search for a name.",
            "Go up to the first floor for the Terezín children's drawings (1942–1944), from Friedl Dicker-Brandeis's secret art classes. Allow about 20 minutes.",
            "See both floors before stepping out to the cemetery: each site admits you once per ticket, and the cemetery path doesn't lead back.",
            "It's a memorial: keep your voice low and don't touch the walls with the names."
          ],
          "photos": "Pinkas Synagogue Prague",
          "wiki": "Pinkas Synagogue",
          "maps": "Pinkas Synagogue, Široká 3, Prague",
          "info": [
            "Mon 21 Dec: 9:00–16:30; entry guaranteed until 16:00.",
            "Same 600 CZK ticket; the Pinkas desk also sells it, plus the Hebrew audio guide (290 CZK).",
            "Visitor Rules: respect the sacred space; no loud talk or guide commentary inside.",
            "Security bag check; no bags over 30 L, no food or drinks.",
            "Stairs up to the drawings on the first floor; not wheelchair accessible.",
            "Personal photos are fine without flash, tripod or selfie stick.",
            "Head covering is required in the cemetery next door; keep the kippah or a hat on hand."
          ],
          "cat": "Pinkas Synagogue",
          "price": "Included in the 600 CZK Jewish Museum ticket (bought for the Old-New)",
          "hours": "Mon 21 Dec 2026: 9:00–16:30 (entry guaranteed until 16:00)",
          "files": [
            {
              "title": "File:Praha Pinkas Synagogue Interior 01.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5c/Praha_Pinkas_Synagogue_Interior_01.jpg/500px-Praha_Pinkas_Synagogue_Interior_01.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Praha_Pinkas_Synagogue_Interior_01.jpg",
              "credit": "Uoaei1, CC BY-SA 4.0",
              "caption": "Main hall: bimah, vaults and walls of names"
            },
            {
              "title": "File:Prague 7 (40255384904).jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/68/Prague_7_%2840255384904%29.jpg/500px-Prague_7_%2840255384904%29.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Prague_7_(40255384904).jpg",
              "credit": "Dani L.G., CC BY 2.0",
              "caption": "Shoah victims' names and dates on the wall"
            },
            {
              "title": "File:Pinkas Synagogue from second floor.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d6/Pinkas_Synagogue_from_second_floor.jpg/500px-Pinkas_Synagogue_from_second_floor.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Pinkas_Synagogue_from_second_floor.jpg",
              "credit": "FloweringDagwood, CC BY 4.0",
              "caption": "Name-covered walls seen from the upper floor"
            },
            {
              "title": "File:Interior of Pinkas Synagogue IMG 2763.JPG",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/01/Interior_of_Pinkas_Synagogue_IMG_2763.JPG/500px-Interior_of_Pinkas_Synagogue_IMG_2763.JPG",
              "page": "https://commons.wikimedia.org/wiki/File:Interior_of_Pinkas_Synagogue_IMG_2763.JPG",
              "credit": "Deror_avi, CC BY-SA 4.0",
              "caption": "Visitors reading the memorial walls of names"
            },
            {
              "title": "File:Prague Praha 2014 Holmstad flott Pinkas synagogue pinkassynagogen drawing children Terezin tegning barn.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/ca/Prague_Praha_2014_Holmstad_flott_Pinkas_synagogue_pinkassynagogen_drawing_children_Terezin_tegning_barn.jpg/500px-Prague_Praha_2014_Holmstad_flott_Pinkas_synagogue_pinkassynagogen_drawing_children_Terezin_tegning_barn.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Prague_Praha_2014_Holmstad_flott_Pinkas_synagogue_pinkassynagogen_drawing_children_Terezin_tegning_barn.jpg",
              "credit": "Øyvind Holmstad, CC BY-SA 3.0",
              "caption": "A Terezín child's drawing in the upstairs exhibit"
            }
          ]
        },
        {
          "id": "mon-cemetery",
          "time": "10:45",
          "name": "Old Jewish Cemetery",
          "address": "Entry via the Pinkas Synagogue, Široká 3, 110 00 Praha 1; exit onto U Starého hřbitova",
          "district": "Praha 1",
          "lat": 50.08934,
          "lng": 14.41723,
          "mode": "walk",
          "getThere": "From Pinkas Synagogue: walk 1 min; the cemetery gate is at the back of the Pinkas courtyard",
          "summary": "Layered gravestones from 1439–1787 and Rabbi Loew's tomb; one-way path, about 30 min",
          "todo": [
            "Follow the marked one-way path from the Pinkas courtyard; it usually takes 30 min. About 12,000 stones from 1439–1787 stand over layered graves.",
            "Find Rabbi Loew's (the Maharal's) tomb of 1609, the most visited grave: shared with his wife Perl, with a lion relief, pebbles and wish notes.",
            "Leave a pebble or a folded wish note at his tomb, as visitors do. Bring the pebble with you from outside.",
            "Look for the astronomer David Gans's small stone (d. 1613), carved with a Star of David and a goose, a pun on his name.",
            "You leave onto U Starého hřbitova by the Klausen Synagogue (partly open, on your ticket). The Ceremonial Hall beside it is closed until 2027."
          ],
          "photos": "Old Jewish Cemetery Prague",
          "wiki": "Old Jewish Cemetery, Prague",
          "maps": "Old Jewish Cemetery, Široká 3, Prague",
          "info": [
            "Mon 21 Dec: 9:00–16:30; ticket sales end 16:00. The only way in is through the Pinkas courtyard.",
            "One entry per site per ticket: finish Pinkas, including the drawings upstairs, before you step into the cemetery.",
            "Men must cover their heads: a warm hat counts, or borrow a kippah at the entrance.",
            "Designated route only. The path is narrow and uneven and may be icy, so wear shoes with good grip.",
            "No food or drinks, not even a takeaway coffee. Personal photos are fine, without flash, tripod or selfie stick.",
            "Step-free access only from U Starého hřbitova (the exit), not via Pinkas."
          ],
          "cat": "Jewish cemetery Prague-Josefov",
          "price": "Included in the Jewish Museum ticket (adult 600 CZK, student under 26 400 CZK)",
          "hours": "Mon 21 Dec 2026: 9:00–16:30 (entry guaranteed until 16:00)",
          "files": [
            {
              "title": "File:2021-10-07 Prague Jewish Cemetery.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d2/2021-10-07_Prague_Jewish_Cemetery.jpg/500px-2021-10-07_Prague_Jewish_Cemetery.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:2021-10-07_Prague_Jewish_Cemetery.jpg",
              "credit": "Bradley Weber, CC BY 2.0",
              "caption": "Layered, tilting gravestones packed together"
            },
            {
              "title": "File:Beit Kevaroth Jewish cemetery Prague Josefov IMG 2812.JPG",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2e/Beit_Kevaroth_Jewish_cemetery_Prague_Josefov_IMG_2812.JPG/500px-Beit_Kevaroth_Jewish_cemetery_Prague_Josefov_IMG_2812.JPG",
              "page": "https://commons.wikimedia.org/wiki/File:Beit_Kevaroth_Jewish_cemetery_Prague_Josefov_IMG_2812.JPG",
              "credit": "Deror_avi, CC BY-SA 4.0",
              "caption": "Rabbi Loew's (Maharal's) tomb with visitors' pebbles"
            },
            {
              "title": "File:Praha Old Jewish Cemetery 20170501 01.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1b/Praha_Old_Jewish_Cemetery_20170501_01.jpg/500px-Praha_Old_Jewish_Cemetery_20170501_01.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Praha_Old_Jewish_Cemetery_20170501_01.jpg",
              "credit": "Uoaei1, CC BY-SA 4.0",
              "caption": "The visitor path through the crowded cemetery"
            },
            {
              "title": "File:Praha, Josefov, 2021 (10).jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/93/Praha%2C_Josefov%2C_2021_%2810%29.jpg/500px-Praha%2C_Josefov%2C_2021_%2810%29.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Praha,_Josefov,_2021_(10).jpg",
              "credit": "Draceane, CC BY-SA 4.0",
              "caption": "Gravestones and steps under winter snow"
            },
            {
              "title": "File:Alter jüdischer Friedhof Prag 5.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8c/Alter_j%C3%BCdischer_Friedhof_Prag_5.jpg/500px-Alter_j%C3%BCdischer_Friedhof_Prag_5.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Alter_j%C3%BCdischer_Friedhof_Prag_5.jpg",
              "credit": "Edelmauswaldgeist, CC BY-SA 4.0",
              "caption": "Old gravestones around a stone tumba"
            }
          ]
        },
        {
          "id": "mon-spanish",
          "time": "11:20",
          "name": "Spanish Synagogue",
          "address": "Vězeňská 141/1, 110 00 Praha 1 (corner of Dušní)",
          "district": "Praha 1",
          "lat": 50.0902,
          "lng": 14.42099,
          "mode": "walk",
          "getThere": "From the Old Jewish Cemetery exit (U Starého hřbitova): walk 5 min (350 m) east via Červená, right down Pařížská, then left along Široká to Dušní",
          "summary": "Gilded Moorish hall, Czech Jewish history exhibition, Kafka statue outside",
          "todo": [
            "Look up at the gilded Moorish-style stucco decoration of the main hall, made in 1882–83.",
            "See 'Jews in the Bohemian Lands, 19th–20th Centuries': emancipation, Czech-Jewish and Zionist movements, the Hilsner Affair, the Holocaust and post-war renewal.",
            "Go up to the gallery (lift available): the exhibition continues there, with a view down into the hall.",
            "Finish in the 1935 winter prayer room upstairs, where the exhibition ends.",
            "Outside, see Jaroslav Róna's 2003 Kafka statue at the Dušní/Vězeňská corner: Kafka riding on the shoulders of an empty suit."
          ],
          "photos": "Spanish Synagogue Prague",
          "wiki": "Spanish Synagogue (Prague)",
          "maps": "Spanish Synagogue, Vězeňská 1, Prague",
          "info": [
            "Mon 21 Dec: 9:00–16:30. Show your Jewish Museum ticket; one entry per ticket.",
            "Ticket office, museum shop and toilets on site; platform lift to the upper floors.",
            "Photos for personal use are fine, without flash, tripod or selfie stick.",
            "35 min (11:20–11:55) covers the hall and the highlights; allow 45 min to read the exhibition properly.",
            "The Kafka statue is outdoors and free, about 20 m from the entrance: a quick photo stop."
          ],
          "cat": "Spanish Synagogue in Prague",
          "price": "Included in the Jewish Museum ticket (adult 600 CZK, student under 26 400 CZK)",
          "hours": "Mon 21 Dec 2026: 9:00–16:30 (entry guaranteed until 16:00)",
          "files": [
            {
              "title": "File:Prague - Spanish Synagogue (55159658317).jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/35/Prague_-_Spanish_Synagogue_%2855159658317%29.jpg/500px-Prague_-_Spanish_Synagogue_%2855159658317%29.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Prague_-_Spanish_Synagogue_(55159658317).jpg",
              "credit": "Jorge Franganillo, CC BY 4.0",
              "caption": "Gilded Moorish hall and Torah ark"
            },
            {
              "title": "File:Spanish Synagogue's dome and rose window - Prague, Czech Republic - May 19, 2019.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/07/Spanish_Synagogue%27s_dome_and_rose_window_-_Prague%2C_Czech_Republic_-_May_19%2C_2019.jpg/500px-Spanish_Synagogue%27s_dome_and_rose_window_-_Prague%2C_Czech_Republic_-_May_19%2C_2019.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Spanish_Synagogue%27s_dome_and_rose_window_-_Prague,_Czech_Republic_-_May_19,_2019.jpg",
              "credit": "Giorgio Galeotti, CC BY 4.0",
              "caption": "Painted dome and the star rose window"
            },
            {
              "title": "File:Prague Spanish Synagogue (51623163085).jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/93/Prague_Spanish_Synagogue_%2851623163085%29.jpg/500px-Prague_Spanish_Synagogue_%2851623163085%29.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Prague_Spanish_Synagogue_(51623163085).jpg",
              "credit": "Bradley Weber, CC BY 2.0",
              "caption": "The hall seen from the upper gallery"
            },
            {
              "title": "File:Spanish Synagogue (52445814629).jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/34/Spanish_Synagogue_%2852445814629%29.jpg/500px-Spanish_Synagogue_%2852445814629%29.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Spanish_Synagogue_(52445814629).jpg",
              "credit": "Kent Wang, CC BY-SA 2.0",
              "caption": "Moorish stucco ornament in red, blue and gold"
            },
            {
              "title": "File:Sinagoga Española, Praga, República Checa, 2022-07-02, DD 29.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4f/Sinagoga_Espa%C3%B1ola%2C_Praga%2C_Rep%C3%BAblica_Checa%2C_2022-07-02%2C_DD_29.jpg/500px-Sinagoga_Espa%C3%B1ola%2C_Praga%2C_Rep%C3%BAblica_Checa%2C_2022-07-02%2C_DD_29.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Sinagoga_Espa%C3%B1ola,_Praga,_Rep%C3%BAblica_Checa,_2022-07-02,_DD_29.jpg",
              "credit": "Diego Delso, CC BY-SA 4.0",
              "caption": "Moorish Revival facade of the synagogue"
            }
          ]
        },
        {
          "id": "mon-cinolter",
          "time": "12:00",
          "name": "Antique Cinolter",
          "address": "Maiselova 57/9, 110 00 Praha 1 – Josefov",
          "district": "Praha 1",
          "lat": 50.08885,
          "lng": 14.41832,
          "mode": "walk",
          "getThere": "From the Spanish Synagogue: walk 4 min (280 m) west along Široká, then left into Maiselova",
          "summary": "Antique jewellery and gems: Bohemian garnets, rings, brooches, silver; run by a gemologist",
          "todo": [
            "Ask to see antique Bohemian garnet jewellery (rings, brooches, earrings, pendants), the shop's speciality. Give your budget up front.",
            "Ask about each piece's age, metal and stones. Gemologist Martin Cinolter founded the shop in 1991 and advises on buying stones.",
            "Ask whether the garnets are Czech pyrope. These are small, mostly 1–7 mm, so a piece with big stones deserves questions.",
            "Ask for a receipt naming the stone, metal and approximate age, and whether an older piece needs export papers to leave the EU.",
            "Browse the rest too: silver sets, glass, porcelain, clocks, watches and religious icons."
          ],
          "photos": "Maiselova Praha",
          "maps": "Antique Cinolter, Maiselova 9, Prague",
          "info": [
            "Mon 21 Dec: 10:00–19:00 (prague.eu and OSM; older listings say 9:30–19:00). Open on Mondays.",
            "Bring a card and some CZK, and ask before you choose a piece.",
            "No prices online. It's a fine-jewellery dealer, so set a budget first.",
            "Tax-free: ask before paying (minimum 2,001 CZK per receipt, passport needed).",
            "Phone +420 222 319 816; website antiquesprague.cz."
          ],
          "hours": "Mon 21 Dec 2026: 10:00–19:00 (may change in Christmas week)",
          "files": [
            {
              "title": "File:Maiselova 57 Prag.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/df/Maiselova_57_Prag.jpg/500px-Maiselova_57_Prag.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Maiselova_57_Prag.jpg",
              "credit": "Ricardalovesmonuments, CC BY-SA 4.0",
              "caption": "Antiques Cinolter shopfront at Maiselova 9"
            },
            {
              "title": "File:Praha Josefov Maiselova 9 vstup.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/be/Praha_Josefov_Maiselova_9_vstup.jpg/500px-Praha_Josefov_Maiselova_9_vstup.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Praha_Josefov_Maiselova_9_vstup.jpg",
              "credit": "JiriMatejicek, CC BY-SA 3.0",
              "caption": "Carved entrance door of Maiselova 57/9"
            },
            {
              "title": "File:Dům57-V-Praha-Josefov2013.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/90/D%C5%AFm57-V-Praha-Josefov2013.jpg/500px-D%C5%AFm57-V-Praha-Josefov2013.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:D%C5%AFm57-V-Praha-Josefov2013.jpg",
              "credit": "Ben Skála, CC BY-SA 3.0",
              "caption": "Ornate upper facade of the shop's building"
            }
          ]
        },
        {
          "id": "mon-koko",
          "time": "12:30",
          "name": "Koko Organic",
          "address": "Biskupská 1753/5, 110 00 Praha 1",
          "district": "Praha 1",
          "lat": 50.09049,
          "lng": 14.43443,
          "mode": "taxi",
          "booking": "book-koko",
          "getThere": "From Antique Cinolter: Bolt/Liftago from the Maiselova/Široká corner, ~8–10 min via the embankment and Revoluční, ~120–200 CZK. Or walk 18 min (1.4 km) via Dlouhá",
          "summary": "Vegetarian and vegan Vietnamese bistro; vegan crispy duck in pho or curry",
          "todo": [
            "Order the vegan crispy duck: pho with duck (239 CZK) or Com Cari curry with duck (239 CZK). Reviewers single it out.",
            "Share a starter: Cuon Bo summer rolls with peanut sauce (129 CZK) or Ha Cao steamed dumplings (139 CZK).",
            "Reviewers say portions are generous, so one main each plus a shared starter is plenty.",
            "For Gal, ask for the vegan version of each dish, and skip the Kem Xoi dessert, which comes with vanilla ice cream.",
            "Leave about 13:25: Trash Vintage is a 5 min walk away."
          ],
          "vegan": "Not fully vegan: it's a 'vegetarian & vegan bistro', and a recent menu marks some mains 'can be made vegan'. Ask 'veganskou verzi, prosím' (the vegan version, please). Good picks: pho with vegan crispy duck 239 CZK, Com Cari đặc biệt green curry with duck 299 CZK, Bun Cha Chay with vegan fish sauce 199–209 CZK, Cuon Bo rolls 129 CZK, Banh Chuoi banana sticky rice 99 CZK. Avoid Kem Xoi (ice cream).",
          "photos": "Biskupská Praha",
          "maps": "Koko Organic, Biskupská 5, Prague",
          "info": [
            "Mon 21 Dec: 11:00–21:00 (official site and Instagram). No holiday notice found; the booking suggests they're open.",
            "Book ahead for 12:30: phone only, +420 777 583 999. The small dining room fills up.",
            "Card and mobile pay accepted, per the spinach.guide listing. Carry some CZK as a backup.",
            "Small dining room that fills up. Google Maps rating 4.9 from 634 reviews (via spinach.guide).",
            "The online menu dates from April 2024. A July menu photo shows some prices 10–40 CZK higher, e.g. sushi 299 CZK, not 259."
          ],
          "cat": "Biskupská (Prague)",
          "price": "Mains 199–299 CZK; vegan crispy duck dishes 239–299 CZK (official menu, Apr 2024)",
          "hours": "Mon 21 Dec 2026: 11:00–21:00 (official site and Instagram; no Christmas notice found)",
          "files": [
            {
              "title": "File:Praha Nove Mesto Biskupska 5.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cf/Praha_Nove_Mesto_Biskupska_5.jpg/500px-Praha_Nove_Mesto_Biskupska_5.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Praha_Nove_Mesto_Biskupska_5.jpg",
              "credit": "JiriMatejicek, CC BY-SA 3.0",
              "caption": "Biskupská 1753/5, the building Koko is in"
            },
            {
              "title": "File:Biskupská street, middle part, Praha.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1b/Biskupsk%C3%A1_street%2C_middle_part%2C_Praha.jpg/500px-Biskupsk%C3%A1_street%2C_middle_part%2C_Praha.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Biskupsk%C3%A1_street,_middle_part,_Praha.jpg",
              "credit": "Pavel Hrdlička, CC BY-SA 4.0",
              "caption": "Street view: Biskupská a few doors from Koko"
            },
            {
              "title": "File:Biskupská street, south part, Praha.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/10/Biskupsk%C3%A1_street%2C_south_part%2C_Praha.jpg/500px-Biskupsk%C3%A1_street%2C_south_part%2C_Praha.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Biskupsk%C3%A1_street,_south_part,_Praha.jpg",
              "credit": "Pavel Hrdlička, CC BY-SA 4.0",
              "caption": "Street view: the south end of Biskupská"
            }
          ]
        },
        {
          "id": "mon-trash",
          "time": "13:30",
          "name": "Trash Vintage Shop",
          "address": "Soukenická 2060/27, 110 00 Praha 1",
          "district": "Praha 1",
          "lat": 50.09153,
          "lng": 14.43124,
          "mode": "walk",
          "getThere": "From Koko Organic: walk 5 min (about 330 m) north up Biskupská, left along Truhlářská, then right to Soukenická 27",
          "summary": "Premium vintage and Y2K clothing; opens 13:00, 5 min walk from Koko",
          "todo": [
            "Browse the Y2K and premium vintage rails; the shop's Instagram bio bills it as 'PREMIUM VINTAGE/Y2K'.",
            "Check @trash_prague on Instagram on Monday morning for new stock or holiday changes.",
            "Check zips, seams and stains before paying, as with any vintage piece.",
            "Look for the entrance at Soukenická 27; Góvinda restaurant is in the same building.",
            "Then walk about 5 min to The Vintage Prague, Truhlářská 4, for 14:00."
          ],
          "photos": "Soukenická Praha",
          "maps": "Trash Vintage Shop, Soukenická 27, Prague",
          "info": [
            "Mon 21 Dec: 13:00–19:00 (Instagram: Mon–Fri 13–19, Sat 13–18, Sun 13–17).",
            "Price level: 'premium vintage', so above thrift-shop prices; no prices online.",
            "Carry some CZK in case cards aren't taken.",
            "The only source found is the shop's Instagram (15K followers); web searches found no reviews or listings."
          ],
          "cat": "Soukenická (Prague)",
          "hours": "Mon 21 Dec 2026: 13:00–19:00 (per Instagram)",
          "files": [
            {
              "title": "File:Govinda Praha.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/45/Govinda_Praha.jpg/500px-Govinda_Praha.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Govinda_Praha.jpg",
              "credit": "Zákupák, Public domain",
              "caption": "Entrance of Soukenická 2060/27, the shop's building"
            },
            {
              "title": "File:Soukenická street, east part, Praha.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5f/Soukenick%C3%A1_street%2C_east_part%2C_Praha.jpg/500px-Soukenick%C3%A1_street%2C_east_part%2C_Praha.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Soukenick%C3%A1_street,_east_part,_Praha.jpg",
              "credit": "Pavel Hrdlička, CC BY-SA 4.0",
              "caption": "Street view: Soukenická by the shop"
            },
            {
              "title": "File:Praha Nove Mesto Soukenicka 25 Hotel Innside.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a4/Praha_Nove_Mesto_Soukenicka_25_Hotel_Innside.jpg/500px-Praha_Nove_Mesto_Soukenicka_25_Hotel_Innside.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Praha_Nove_Mesto_Soukenicka_25_Hotel_Innside.jpg",
              "credit": "JiriMatejicek, CC BY-SA 3.0",
              "caption": "Street view: Hotel Innside next door at no. 25"
            }
          ]
        },
        {
          "id": "mon-vintageprague",
          "time": "14:00",
          "name": "The Vintage Prague",
          "address": "Truhlářská 1110/4, 110 00 Praha 1 (second shop at Truhlářská 1115/12)",
          "district": "Praha 1",
          "lat": 50.0898,
          "lng": 14.42896,
          "mode": "walk",
          "getThere": "From Trash Vintage: walk 5 min (about 340 m) south-west down Truhlářská to No. 4",
          "summary": "Designer vintage sourced from Japan: bags, labels, coats; two shops on the same street",
          "todo": [
            "Look for designer bags and labels: the shop calls itself a 'vintage specialty from Japan'; older reviews mention Kenzo, Miu Miu, Jil Sander.",
            "Before paying for a bag, check the serial or date code, even stitching, engraved solid hardware and logo alignment at the seams.",
            "Ask where the piece was sourced and whether it was authenticated, and get a receipt naming the brand and item.",
            "Treat a price far below the usual resale price as a red flag, even in a good shop.",
            "If time allows, pop into the second shop a little further up the street at Truhlářská 12."
          ],
          "photos": "Truhlářská Praha",
          "maps": "The Vintage Prague, Truhlářská 4, Prague",
          "info": [
            "Mon 21 Dec: 11:00–19:00",
            "Prices: none published; guides call it high-end and 'more on the expensive side'",
            "Most Prague shops take cards, but carry some CZK",
            "Tax-free: only if the shop offers it and one receipt reaches 2,001 CZK; ask before paying, passport needed",
            "Ignore old listings at Petrské nám. 1: the shop is now on Truhlářská"
          ],
          "cat": "Truhlářská (Prague)",
          "hours": "Mon 21 Dec 2026: 11:00–19:00 (shop's Instagram: Mon–Sat 11:00–19:00)",
          "files": [
            {
              "title": "File:Truhlářská 1110 (Prague).jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1d/Truhl%C3%A1%C5%99sk%C3%A1_1110_%28Prague%29.jpg/500px-Truhl%C3%A1%C5%99sk%C3%A1_1110_%28Prague%29.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Truhl%C3%A1%C5%99sk%C3%A1_1110_(Prague).jpg",
              "credit": "Ricardalovesmonuments, CC BY-SA 4.0",
              "caption": "Truhlářská 1110/4, the shop's building"
            },
            {
              "title": "File:Truhlářská 1109 (Prague) 1.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9c/Truhl%C3%A1%C5%99sk%C3%A1_1109_%28Prague%29_1.jpg/500px-Truhl%C3%A1%C5%99sk%C3%A1_1109_%28Prague%29_1.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Truhl%C3%A1%C5%99sk%C3%A1_1109_(Prague)_1.jpg",
              "credit": "Ricardalovesmonuments, CC BY-SA 4.0",
              "caption": "Street view: the neighbouring house, Truhlářská 1109"
            },
            {
              "title": "File:Praha, Truhlářská.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/Praha%2C_Truhl%C3%A1%C5%99sk%C3%A1.jpg/500px-Praha%2C_Truhl%C3%A1%C5%99sk%C3%A1.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Praha,_Truhl%C3%A1%C5%99sk%C3%A1.jpg",
              "credit": "ŠJů, CC BY-SA 3.0",
              "caption": "Street view: Truhlářská outside the shop"
            }
          ]
        },
        {
          "id": "mon-youngdust",
          "time": "14:30",
          "name": "Young Dust Vintage Store",
          "address": "Benediktská 1006/12, 110 00 Praha 1",
          "district": "Praha 1",
          "lat": 50.09007,
          "lng": 14.42739,
          "mode": "walk",
          "getThere": "From The Vintage Prague: walk 3 min (about 220 m) west across náměstí Republiky into Benediktská",
          "summary": "Handpicked vintage streetwear: Levi's jeans, retro track jackets, varsity jackets",
          "todo": [
            "Dig through the jeans: guides single out a big denim selection, Levi's included.",
            "Look for retro Nike, Adidas and Lacoste track jackets, varsity jackets and oversized logo T-shirts.",
            "Check the upcycled pieces and the small designer section.",
            "Most stock is unisex; vintage sizes vary, so try things on before buying."
          ],
          "photos": "Benediktská Praha",
          "maps": "Young Dust Vintage Store, Benediktská 12, Prague",
          "info": [
            "Mon 21 Dec: 12:00–19:00 (Instagram); firmy.cz says from 11:00. Open at 14:30 either way",
            "Prices: calls itself 'premium vintage'; no prices online",
            "Carry a card and some CZK",
            "Phone +420 731 615 052"
          ],
          "hours": "Mon 21 Dec 2026: 12:00–19:00 per the shop's Instagram (firmy.cz says 11:00–19:00)",
          "files": [
            {
              "title": "File:Benediktská 12.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b7/Benediktsk%C3%A1_12.jpg/500px-Benediktsk%C3%A1_12.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Benediktsk%C3%A1_12.jpg",
              "credit": "Jakub Stránský, CC BY-SA 4.0",
              "caption": "Benediktská 1006/12, the shop's building"
            },
            {
              "title": "File:Praha Stare mesto cp1006 2.JPG",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1e/Praha_Stare_mesto_cp1006_2.JPG/500px-Praha_Stare_mesto_cp1006_2.JPG",
              "page": "https://commons.wikimedia.org/wiki/File:Praha_Stare_mesto_cp1006_2.JPG",
              "credit": "Gampe, CC BY-SA 3.0",
              "caption": "Benediktská lane with the no. 12 block (yellow)"
            },
            {
              "title": "File:Praha Stare mesto cp1006 1.JPG",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c8/Praha_Stare_mesto_cp1006_1.JPG/500px-Praha_Stare_mesto_cp1006_1.JPG",
              "page": "https://commons.wikimedia.org/wiki/File:Praha_Stare_mesto_cp1006_1.JPG",
              "credit": "Gampe, CC BY-SA 3.0",
              "caption": "Benediktská 12 at the end of the lane"
            }
          ]
        },
        {
          "id": "mon-bricabrac",
          "time": "15:00",
          "name": "Bric a Brac Antiques",
          "address": "Týnská 627/7, 110 00 Praha 1",
          "district": "Praha 1",
          "lat": 50.08804,
          "lng": 14.42293,
          "mode": "walk",
          "getThere": "From Young Dust: walk 6 min (about 450 m) via Masná, past the apartment, then Malá Štupartská and Týnská",
          "summary": "Two crammed antique shops: clocks, glass, porcelain, toys and curios; owner Miloš",
          "todo": [
            "Look at the clocks and watches: pocket watches, wristwatches, mantel and cuckoo clocks are core stock on the shop's site.",
            "Browse the glass and porcelain: perfume and soda bottles, figurines, tea and coffee sets, collectors' plates.",
            "Visit both shops across the courtyard; if one is locked, the owner is usually in the other.",
            "Ask the owner, Miloš, about anything you like; reviewers say he knows the story behind each piece.",
            "On bigger buys, make a polite offer with cash in hand; haggling isn't confirmed, but 2026 reviews call prices fair."
          ],
          "photos": "Týnská 7 Praha",
          "maps": "Bric a Brac Antiques, Týnská 7, Prague",
          "info": [
            "Mon 21 Dec: 11:00–18:00 (Google) or 10:30–18:30 (website); the 15:00–15:40 slot fits either",
            "Bring CZK cash: it also helps when asking for a discount",
            "Phone +420 606 873 955 (Google listing) or +420 222 326 484 (prague.eu)",
            "Narrow aisles full of breakables: drop bulky bags at the apartment, which you pass on the way",
            "Old, pricey antiques may need a Czech export certificate (up to 30 days): ask before buying"
          ],
          "cat": "Týnská (Prague)",
          "hours": "Mon 21 Dec 2026: open; 11:00–18:00 (Google) or 10:30–18:30 (shop website)",
          "files": [
            {
              "title": "File:Týnská 7 dvůr.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/72/T%C3%BDnsk%C3%A1_7_dv%C5%AFr.jpg/500px-T%C3%BDnsk%C3%A1_7_dv%C5%AFr.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:T%C3%BDnsk%C3%A1_7_dv%C5%AFr.jpg",
              "credit": "Dobroš, CC BY-SA 4.0",
              "caption": "Courtyard of Týnská 7 with the Bric a Brac sign"
            },
            {
              "title": "File:Týnská 7 průjezd.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4d/T%C3%BDnsk%C3%A1_7_pr%C5%AFjezd.jpg/500px-T%C3%BDnsk%C3%A1_7_pr%C5%AFjezd.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:T%C3%BDnsk%C3%A1_7_pr%C5%AFjezd.jpg",
              "credit": "Dobroš, CC BY-SA 4.0",
              "caption": "Vaulted passage from Týnská into the courtyard"
            },
            {
              "title": "File:Týnská 7 průčelí.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/87/T%C3%BDnsk%C3%A1_7_pr%C5%AF%C4%8Del%C3%AD.jpg/500px-T%C3%BDnsk%C3%A1_7_pr%C5%AF%C4%8Del%C3%AD.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:T%C3%BDnsk%C3%A1_7_pr%C5%AF%C4%8Del%C3%AD.jpg",
              "credit": "Dobroš, CC BY-SA 4.0",
              "caption": "Street facade of Týnská 627/7"
            },
            {
              "title": "File:Týnská 7 jz nároží 01.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/92/T%C3%BDnsk%C3%A1_7_jz_n%C3%A1ro%C5%BE%C3%AD_01.jpg/500px-T%C3%BDnsk%C3%A1_7_jz_n%C3%A1ro%C5%BE%C3%AD_01.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:T%C3%BDnsk%C3%A1_7_jz_n%C3%A1ro%C5%BE%C3%AD_01.jpg",
              "credit": "Dobroš, CC BY-SA 4.0",
              "caption": "House corner with the Václav Budovec statue"
            },
            {
              "title": "File:Praha, Ungelt, 2021 (01).jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/93/Praha%2C_Ungelt%2C_2021_%2801%29.jpg/500px-Praha%2C_Ungelt%2C_2021_%2801%29.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Praha,_Ungelt,_2021_(01).jpg",
              "credit": "Draceane, CC BY-SA 4.0",
              "caption": "The same house in winter snow"
            }
          ]
        },
        {
          "id": "mon-konecny",
          "time": "15:40",
          "name": "Antique Pavel Konečný",
          "address": "Dlouhá 707/22, 110 00 Praha 1 (ground floor of the Hotel Antik building)",
          "district": "Praha 1",
          "lat": 50.0899,
          "lng": 14.42399,
          "mode": "walk",
          "getThere": "From Bric a Brac: walk 5 min (~350 m) north along Týnská, past the apartment, to Dlouhá 22 (Hotel Antik building)",
          "summary": "Small antique shop by the apartment: porcelain, ceramics, glass and curios",
          "todo": [
            "Look through the porcelain and ceramics: coffee and tea sets, decorative plates, figurines, vases and spa cups.",
            "Ask for Czechoslovak-era ceramics by name. It's a general antique shop ('from thimble to furniture'), not a ceramics specialist.",
            "Browse the small curiosities: old Christmas ornaments, postcards, pocket knives, toys, chess sets and paperweights.",
            "Check Instagram @antique_konecny beforehand for recent stock; the website gallery isn't kept up to date.",
            "Drop purchases at the apartment (1 min away) before walking on to Palladium."
          ],
          "photos": "Dlouhá 22 Praha",
          "maps": "Starožitnosti Konečný, Dlouhá 22, Prague",
          "info": [
            "Mon 21 Dec: 10:00–18:00; closed 24–27 Dec",
            "Free to browse",
            "May be cash only: bring cash",
            "Not VAT-registered, so no tax-free form here",
            "Phone +420 222 320 993; WhatsApp +420 606 102 716",
            "Ask before taking photos"
          ],
          "cat": "Dlouhá (Prague)",
          "hours": "Mon 21 Dec 2026: 10:00–18:00 (shop website; firmy.cz shows the same for 21 Dec)",
          "files": [
            {
              "title": "File:Dlouhá 22 (Prague).jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/94/Dlouh%C3%A1_22_%28Prague%29.jpg/500px-Dlouh%C3%A1_22_%28Prague%29.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Dlouh%C3%A1_22_(Prague).jpg",
              "credit": "Ricardalovesmonuments, CC BY-SA 4.0",
              "caption": "Hotel Antik house with the Starožitnosti shop"
            },
            {
              "title": "File:Prague - Dlouhá.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/88/Prague_-_Dlouh%C3%A1.jpg/500px-Prague_-_Dlouh%C3%A1.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Prague_-_Dlouh%C3%A1.jpg",
              "credit": "Tiia Monto, CC BY-SA 4.0",
              "caption": "Hotel Antik on Dlouhá street"
            },
            {
              "title": "File:Měšťanský dům U zlaté kotvy (Staré Město), Praha 1, Dlouhá 22, Staré Město.JPG",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0b/M%C4%9B%C5%A1%C5%A5ansk%C3%BD_d%C5%AFm_U_zlat%C3%A9_kotvy_%28Star%C3%A9_M%C4%9Bsto%29%2C_Praha_1%2C_Dlouh%C3%A1_22%2C_Star%C3%A9_M%C4%9Bsto.JPG/500px-M%C4%9B%C5%A1%C5%A5ansk%C3%BD_d%C5%AFm_U_zlat%C3%A9_kotvy_%28Star%C3%A9_M%C4%9Bsto%29%2C_Praha_1%2C_Dlouh%C3%A1_22%2C_Star%C3%A9_M%C4%9Bsto.JPG",
              "page": "https://commons.wikimedia.org/wiki/File:M%C4%9B%C5%A1%C5%A5ansk%C3%BD_d%C5%AFm_U_zlat%C3%A9_kotvy_(Star%C3%A9_M%C4%9Bsto),_Praha_1,_Dlouh%C3%A1_22,_Star%C3%A9_M%C4%9Bsto.JPG",
              "credit": "Michal Kmínek, CC BY-SA 3.0",
              "caption": "Dlouhá 22 with the antique shop at street level"
            }
          ]
        },
        {
          "id": "mon-palladium",
          "time": "16:15",
          "name": "Palladium shopping centre",
          "address": "náměstí Republiky 1, 110 00 Praha 1",
          "district": "Praha 1",
          "lat": 50.08921,
          "lng": 14.4286,
          "mode": "walk",
          "getThere": "From Konečný: walk 7 min (~490 m) east to náměstí Republiky; the main entrance faces the square",
          "summary": "Last shopping: ask for tax-free before paying; vegan-friendly buffet on level +2",
          "todo": [
            "Ask 'Tax free?' at the till before paying. You need over 2,000 CZK incl. VAT (2,001+) in one shop, on one day.",
            "Hand over the physical passport. Check that the receipt or form shows your name and passport number.",
            "Keep tax-free goods unused, with receipts, in the cabin bag; customs at T1 may ask to see them.",
            "Leave coats at the Christmas cloakroom on level -1 (12:00–20:00, 30 CZK per item).",
            "Gal can eat at Dhaba Beas on level +2; buy flight snacks at Albert on level -2 (to 22:00)."
          ],
          "photos": "Palladium Praha",
          "cat": "Palladium (Prague)",
          "maps": "Palladium, náměstí Republiky 1, Prague",
          "vegan": "Level +2: Dhaba Beas (11:00–21:00) is an Indian vegetarian self-service buffet, paid by weight, with vegan dishes. Ask which are vegan; skip paneer, raita and creamy curries. For later or the flight: Albert on level -2 (to 22:00) has bread, fruit, nuts and crisps; 'veganské' on a label means vegan.",
          "info": [
            "Mon 21 Dec: shops 9:00–22:00, stores over 200 m² to 21:00; Albert 7:00–22:00; Infokiosk (floor 0) 9:00–21:00",
            "Tax-free: over 2,000 CZK incl. VAT, one shop, one day; the physical passport is needed",
            "Tax-free shops include H&M, C&A, Marks & Spencer, Levi's, Tommy Hilfiger, Sephora, Douglas, Swarovski, Pandora, Manufaktura, Luxor and Sportisimo",
            "Shops can opt out of tax-free for the year, so ask before you pay",
            "Christmas cloakroom, level -1: 12:00–20:00 until 23 Dec, 30 CZK per item",
            "Christmas market stalls in front of the main entrance on náměstí Republiky"
          ],
          "wiki": "Palladium (Prague)",
          "hours": "Mon 21 Dec 2026: shops 9:00–22:00 (stores over 200 m² to 21:00), Albert 7:00–22:00, building 7:00–23:00",
          "files": [
            {
              "title": "File:Vánoce Praha Palladium 2021 2.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/38/V%C3%A1noce_Praha_Palladium_2021_2.jpg/500px-V%C3%A1noce_Praha_Palladium_2021_2.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:V%C3%A1noce_Praha_Palladium_2021_2.jpg",
              "credit": "Karelj, CC BY-SA 4.0",
              "caption": "Palladium lit up at Christmas, with the tree"
            },
            {
              "title": "File:Palladium, Praga - BugWarp 01.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/77/Palladium%2C_Praga_-_BugWarp_01.jpg/500px-Palladium%2C_Praga_-_BugWarp_01.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Palladium,_Praga_-_BugWarp_01.jpg",
              "credit": "BugWarp, CC BY-SA 4.0",
              "caption": "The former barracks facade on náměstí Republiky"
            },
            {
              "title": "File:Palladium (1).jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/37/Palladium_%281%29.jpg/500px-Palladium_%281%29.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Palladium_(1).jpg",
              "credit": "Elekes Andor, CC BY-SA 4.0",
              "caption": "Palladium main entrance"
            },
            {
              "title": "File:Interior of Palladium, Prague (02).jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/39/Interior_of_Palladium%2C_Prague_%2802%29.jpg/500px-Interior_of_Palladium%2C_Prague_%2802%29.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Interior_of_Palladium,_Prague_(02).jpg",
              "credit": "Anaj7, CC BY-SA 4.0",
              "caption": "Atrium with Christmas decorations"
            },
            {
              "title": "File:Palladium (3).jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b1/Palladium_%283%29.jpg/500px-Palladium_%283%29.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Palladium_(3).jpg",
              "credit": "Elekes Andor, CC BY-SA 4.0",
              "caption": "Escalators and shop galleries inside"
            }
          ]
        },
        {
          "home": true,
          "district": "Praha 1",
          "address": "Residence Masná, Masná 1059/5, 110 00 Praha 1",
          "cat": "Masná (Prague)",
          "photos": "Masná Praha",
          "maps": "Residence Masná, Masná 5, Prague",
          "id": "mon-pack",
          "time": "18:00",
          "label": "Evening",
          "name": "Pack and book the airport ride",
          "mode": "walk",
          "getThere": "From Palladium: walk 6 min (~450 m) west across náměstí Republiky back to Masná",
          "summary": "Pack, spend leftover CZK, and pre-book Tuesday's ride to Terminal 1",
          "todo": [
            "Pre-book the ride for 4 hours before the flight; morning rush and airport roadworks can slow the 30-minute drive.",
            "Liftago: calendar icon in the app, pickup Masná 5, destination Terminal 1. The driver's price shows before you confirm.",
            "Or use Uber Reserve (price locked, free cancellation until 1 h before), or Bolt's scheduled ride if the app shows it.",
            "Spend coins and small notes tonight: the Old Town Square market (4 min) or Albert at Palladium, both open to 22:00.",
            "Pack tax-free goods, receipts and both passports in the cabin bag; liquids over 100 ml go in the checked bag."
          ],
          "vegan": "Leftover-CZK snacks for Gal: at the Old Town Square market, hot apple punch and roasted chestnuts are the safe picks; trdelník and most cakes contain butter or egg. For the flight, buy bread, fruit and nuts at Albert. Hummus and spreads count as liquids at T1 (100 ml max).",
          "info": [
            "Liftago: pre-order up to 30 days ahead in Prague, rides over 3 km; card or cash; a cancellation fee may apply",
            "Uber Reserve works for Prague Airport: book up to 90 days ahead, price locked, free cancellation until 1 h before pickup",
            "Bolt: the app lists scheduled rides 30 min to 90 days ahead where available; check for the option tonight",
            "Fare to T1 roughly 500–800 CZK (2026 guide estimates; the app shows the exact price)",
            "Don't change CZK back at the airport. Spend coins first and part-pay a bill with notes",
            "The tax-free refund at Interchange in T1 can be paid in EUR"
          ],
          "hours": "Evening at the apartment. Nearby: Old Town Square market to 22:00, Albert (Palladium) to 22:00",
          "files": [
            {
              "title": "File:Masná 5 (Prague).jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d0/Masn%C3%A1_5_%28Prague%29.jpg/500px-Masn%C3%A1_5_%28Prague%29.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Masn%C3%A1_5_(Prague).jpg",
              "credit": "Ricardalovesmonuments, CC BY-SA 4.0",
              "caption": "Masná 1059/5, the apartment building"
            },
            {
              "title": "File:Praha Stare Mesto Masna 7 b.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a5/Praha_Stare_Mesto_Masna_7_b.jpg/500px-Praha_Stare_Mesto_Masna_7_b.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Praha_Stare_Mesto_Masna_7_b.jpg",
              "credit": "JiriMatejicek, CC BY-SA 4.0",
              "caption": "Masná 5 (left) next to no. 7"
            },
            {
              "title": "File:Praha, Masná.JPG",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/05/Praha%2C_Masn%C3%A1.JPG/500px-Praha%2C_Masn%C3%A1.JPG",
              "page": "https://commons.wikimedia.org/wiki/File:Praha,_Masn%C3%A1.JPG",
              "credit": "Palickap, CC BY-SA 4.0",
              "caption": "Masná street at the corner of Rybná"
            },
            {
              "title": "File:Praha Stare Mesto namesticko Masna Mala Stupartska.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8c/Praha_Stare_Mesto_namesticko_Masna_Mala_Stupartska.jpg/500px-Praha_Stare_Mesto_namesticko_Masna_Mala_Stupartska.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Praha_Stare_Mesto_namesticko_Masna_Mala_Stupartska.jpg",
              "credit": "JiriMatejicek, CC BY-SA 3.0",
              "caption": "Small square at the end of Masná street"
            }
          ]
        }
      ]
    },
    {
      "date": "2026-12-22",
      "tab": "Tue 22",
      "title": "Flight home",
      "note": "Terminal 1. Enter your flight time and the app shows when to leave (4 h before).",
      "stops": [
        {
          "id": "tue-airport",
          "time": "08:00",
          "flight": true,
          "leaveBefore": 240,
          "name": "Václav Havel Airport Prague, Terminal 1 (Departures)",
          "address": "Terminal 1, Aviatická 1017/2, 161 00 Praha 6 – Ruzyně",
          "district": "Praha 6",
          "lat": 50.10841,
          "lng": 14.26944,
          "mode": "taxi",
          "booking": "book-taxi",
          "getThere": "From the apartment (Masná 5): Liftago or Bolt to 'Terminal 1 – Departures', about 35 min (45–60 at rush hour), ~500–700 CZK",
          "summary": "Taxi to T1, tax-free kiosk, Interchange, check-in, passport control, gate security",
          "todo": [
            "Taxi from Masná 5 to 'Terminal 1 – Departures', doors A/B: about 35 min, 45–60 at rush hour (roadworks). Paid in the app.",
            "Tax-free kiosk in the T1 departure hall, before check-in: scan each form, passports and goods at hand. Paper or failed form: customs desk, same hall.",
            "Interchange counter next to the kiosks: give the validated forms and passport, ask for EUR cash (fee 49–400 CZK), or choose a card refund instead.",
            "Check in at your airline's desks (see the boards). Israeli airlines start with a short security interview: have the booking and hotel details ready.",
            "Passport control: staffed booths for Israeli passports (no e-gates), EES photo or fingerprint check. Security screening comes after, at the pier gates (100 ml liquids)."
          ],
          "photos": "Prague Airport Terminal 1",
          "wiki": "Václav Havel Airport Prague",
          "maps": "Terminal 1 Departures, Václav Havel Airport Prague",
          "vegan": "Little confirmed vegan hot food at T1, so pack Gal's food: sandwich, fruit, nuts (hummus and spreads count as liquids). Landside: Starbucks T1 (6:30–22:30) is tagged 'vegan options'; ask for oat milk, 'ovesné mléko'. 5 min walk to T2's public area: Billa (6:00–21:00) and Banh-mi-ba (7:00–21:00; tofu, no mayo or pâté). Airside: PAUL near Pier A (24 h) and Zigolini; ask what's vegan. Airport prices unverified. Order a vegan airline meal (VGML) at least 24 h before the flight, so by Monday.",
          "info": [
            "Tue 22 Dec is a normal working day (Czech school holidays start Wed 23), so weekday rush hours apply: about 7:00–9:00 and 15:30–18:30.",
            "Roadworks at the Aviatická × Lipská interchange, 17 Dec 2026 – 30 Apr 2027: queues at peak times. Public transport isn't affected.",
            "All Prague–Tel Aviv flights use T1 (non-Schengen). Liquids max 100 ml each, in one 1-litre bag.",
            "Pre-Christmas passport queues for non-EU passports (airport notices 8–9 Dec, still listed 18 Dec).",
            "Liftago pre-order: up to 30 days ahead, rides over 3 km; the driver's price shows before you confirm. Card or cash. Uber Reserve also works.",
            "Backup: metro A Staroměstská → Nádraží Veleslavín, trolleybus 59 to Terminál 1, about 50 min, 46 CZK each (+20 CZK per big suitcase).",
            "Forecast (18 Dec): 1–4 °C, dry; fog likely overnight until about 8:00. Check flight status that morning."
          ],
          "cat": "Terminal 1 of Prague Ruzyně Airport",
          "price": "Taxi about 500–700 CZK per car (fixed app quote); tax-free cash payout fee 49–400 CZK",
          "hours": "Tue 22 Dec 2026: terminal 24 h; VAT kiosks + Interchange (T1 landside) 0:15–23:45; customs tax-free desk 5:30–23:30",
          "files": [
            {
              "title": "File:Check-in at Terminal 1, Prague Airport.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e1/Check-in_at_Terminal_1%2C_Prague_Airport.jpg/500px-Check-in_at_Terminal_1%2C_Prague_Airport.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Check-in_at_Terminal_1,_Prague_Airport.jpg",
              "credit": "Pavel Hrdlička, CC BY-SA 4.0",
              "caption": "Terminal 1 check-in hall (departures)"
            },
            {
              "title": "File:Security check in Terminal 1, Prague Airport.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/ca/Security_check_in_Terminal_1%2C_Prague_Airport.jpg/500px-Security_check_in_Terminal_1%2C_Prague_Airport.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Security_check_in_Terminal_1,_Prague_Airport.jpg",
              "credit": "Pavel Hrdlička, CC BY-SA 4.0",
              "caption": "Passport and security check to the A–B gates"
            },
            {
              "title": "File:Taxis in front of the Terminal 1, Prague Airport.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a3/Taxis_in_front_of_the_Terminal_1%2C_Prague_Airport.jpg/500px-Taxis_in_front_of_the_Terminal_1%2C_Prague_Airport.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Taxis_in_front_of_the_Terminal_1,_Prague_Airport.jpg",
              "credit": "Pavel Hrdlička, CC BY-SA 4.0",
              "caption": "Taxi kerb in front of Terminal 1"
            },
            {
              "title": "File:Ruzyně, letiště, terminál 1.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/13/Ruzyn%C4%9B%2C_leti%C5%A1t%C4%9B%2C_termin%C3%A1l_1.jpg/500px-Ruzyn%C4%9B%2C_leti%C5%A1t%C4%9B%2C_termin%C3%A1l_1.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Ruzyn%C4%9B,_leti%C5%A1t%C4%9B,_termin%C3%A1l_1.jpg",
              "credit": "ŠJů, CC BY 4.0",
              "caption": "Terminal 1 frontage with the PRAHA sign"
            },
            {
              "title": "File:Ruzyně, terminál 1, v noci.jpg",
              "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b5/Ruzyn%C4%9B%2C_termin%C3%A1l_1%2C_v_noci.jpg/500px-Ruzyn%C4%9B%2C_termin%C3%A1l_1%2C_v_noci.jpg",
              "page": "https://commons.wikimedia.org/wiki/File:Ruzyn%C4%9B,_termin%C3%A1l_1,_v_noci.jpg",
              "credit": "ŠJů, CC BY 4.0",
              "caption": "Terminal 1 kerb and frontage at night"
            }
          ]
        }
      ]
    }
  ],
  "bookings": [
    {
      "id": "book-alchemy",
      "title": "Speculum Alchemiae, 10:30 English tour for 2",
      "date": "2026-12-19",
      "time": "10:30",
      "stop": "sat-alchemy",
      "url": null,
      "phone": "+420 773 645 234",
      "note": "No online booking: call, or email info@alchemiae.cz. Or walk in by 10:15 and join the next free tour."
    },
    {
      "id": "book-maitrea",
      "title": "Maitrea, table for 2 at 12:00",
      "date": "2026-12-19",
      "time": "12:00",
      "stop": "sat-maitrea",
      "url": "https://www.restaurace-maitrea.cz/rezervace/",
      "phone": "+420 221 711 631",
      "note": "Free online booking, 90-min table. It opens at 12:00 on Saturdays."
    },
    {
      "id": "book-pingpong",
      "title": "Ping pong table at Infinit Step, 14:00–15:00 (optional)",
      "date": "2026-12-19",
      "time": "14:00",
      "stop": "sat-pingpong",
      "url": "https://memberzone.cz/infinit_step_sportcentrum/Scheduler.aspx",
      "phone": "+420 733 141 630",
      "note": "Register, open the 'STOLNÍ TENIS' tab and pick 14:00, or call reception. Walk-in only if a table is free."
    },
    {
      "id": "book-linh",
      "title": "Linh, table for 2 at 19:00",
      "date": "2026-12-20",
      "time": "19:00",
      "stop": "sun-linh",
      "url": "https://embed.choiceqr.com/booking/linh-s-vegan-corner?lang=en",
      "phone": "+420 608 045 711",
      "note": "Book online via ChoiceQR (the 'Reserve table' button on thelinh.cz), or call or WhatsApp +420 608 045 711"
    },
    {
      "id": "book-jewish",
      "title": "Jewish Museum: 2 adult 'Prague Jewish Town' tickets for Mon 21 Dec",
      "date": "2026-12-21",
      "time": "09:30",
      "stop": "mon-oldnew",
      "url": "https://www.jewishmuseum.cz/en/info/visit/admission/",
      "phone": "+420 222 749 464",
      "note": "Buy online by Sunday night (non-refundable) and keep the e-ticket on your phone. Or the Visitor Centre, Maiselova 15, from 9:00."
    },
    {
      "id": "book-koko",
      "title": "Koko Organic, table for 2 at 12:30 (small and busy)",
      "date": "2026-12-21",
      "time": "12:30",
      "stop": "mon-koko",
      "url": null,
      "phone": "+420 777 583 999",
      "note": "Phone only (no online booking). Call or text +420 777 583 999."
    },
    {
      "id": "book-taxi",
      "title": "Airport taxi to Terminal 1, 4 h before the flight",
      "date": "2026-12-22",
      "time": null,
      "stop": "tue-airport",
      "url": "https://order.liftago.com/taxi",
      "phone": "+420 266 266 000",
      "note": "Liftago app (Pre-order icon) or web, pickup 'Later': Masná 5 → Terminal 1 Departures, up to 30 days ahead; backup Bolt app 'Schedule'"
    }
  ],
  "buy": [
    {
      "id": "buy-mon-oldnew",
      "date": "2026-12-21",
      "stop": "mon-oldnew",
      "title": "Jewish Museum 'Prague Jewish Town' ticket (all sites incl. Old-New)",
      "price": "600 CZK adult (students under 26 400 CZK; Adam is 26, so adult)",
      "czk": 600,
      "per": "person",
      "estimate": false,
      "note": "1,200 CZK for both. Buy online (pick 21 Dec) or at the Visitor Centre, Maiselova 15. Same ticket covers Pinkas, the cemetery and Spanish."
    },
    {
      "id": "buy-mon-koko",
      "date": "2026-12-21",
      "stop": "mon-koko",
      "title": "Lunch at Koko Organic",
      "price": "About 350 CZK per person for a main and a drink (estimate)",
      "czk": 350,
      "per": "person",
      "estimate": true,
      "note": "Duck pho 239 or curry 299 CZK, plus tea or lemonade at about 70–110 CZK. Add about 130 CZK for a shared starter."
    },
    {
      "id": "buy-mon-koko-2",
      "date": "2026-12-21",
      "stop": "mon-koko",
      "title": "Bolt/Liftago, Cinolter to Koko Organic",
      "price": "About 120–200 CZK per ride (estimate)",
      "czk": 160,
      "per": "group",
      "estimate": true,
      "note": "About 2.5 km, 8–10 min. The app shows a fixed price before you book."
    },
    {
      "id": "buy-sat-alchemy",
      "date": "2026-12-19",
      "stop": "sat-alchemy",
      "title": "Speculum Alchemiae tour",
      "price": "200 CZK adult, 150 CZK student 15–26 (cash only)",
      "czk": 200,
      "per": "person",
      "total": 350,
      "estimate": false,
      "note": "Adam pays 150 with his Bar-Ilan card, Gal 200. Cash only, so bring CZK (EUR 10/8 is a worse rate)."
    },
    {
      "id": "buy-sat-maitrea",
      "date": "2026-12-19",
      "stop": "sat-maitrea",
      "title": "Lunch at Maitrea (main + drink)",
      "price": "~480 CZK per person (estimate): main 325–375 CZK + lemonade 105–115 CZK",
      "czk": 480,
      "per": "person",
      "estimate": true,
      "note": "À la carte only on Saturday; dessert 175–215 CZK extra; add about 10% tip"
    },
    {
      "id": "buy-sat-sportisimo",
      "date": "2026-12-19",
      "stop": "sat-sportisimo",
      "title": "Men's swim trunks (Adam)",
      "price": "about 230–330 CZK (Lotto 229, Arena 279, Speedo 329 CZK on the Sportisimo e-shop sale, 18 Dec)",
      "czk": 300,
      "per": "person",
      "people": 1,
      "estimate": true,
      "note": "E-shop sale prices; stock and prices in the Palladium store may differ"
    },
    {
      "id": "buy-sat-sportisimo-2",
      "date": "2026-12-19",
      "stop": "sat-sportisimo",
      "title": "Women's swimsuit (Gal)",
      "price": "about 200–400 CZK (Axis two-piece 199, AQUOS MONJA one-piece 279, Nike one-piece 399 CZK on the e-shop sale, 18 Dec)",
      "czk": 300,
      "per": "person",
      "people": 1,
      "estimate": true,
      "note": "E-shop sale prices; stock and prices in the Palladium store may differ. Calzedonia in Palladium is a pricier backup."
    },
    {
      "id": "buy-sat-sportisimo-3",
      "date": "2026-12-19",
      "stop": "sat-sportisimo",
      "title": "Flip-flops or pool slides",
      "price": "about 50–250 CZK a pair (AQUOS from 49 CZK, AQUOS XEDAN and Speedo 249 CZK on the e-shop)",
      "czk": 200,
      "per": "person",
      "estimate": true,
      "note": "Infinit Step's wellness reception also sells beach shoes"
    },
    {
      "id": "buy-sat-pingpong",
      "date": "2026-12-19",
      "stop": "sat-pingpong",
      "title": "Table tennis, 1 table-hour (Saturday)",
      "price": "210 CZK per table per 60 min (Sat–Sun, 7:00–22:30)",
      "czk": 210,
      "per": "group",
      "estimate": false,
      "note": "Official price list, listed per 60 min. Infinit card holders get 5% off. No student price for sports."
    },
    {
      "id": "buy-sat-pingpong-2",
      "date": "2026-12-19",
      "stop": "sat-pingpong",
      "title": "Paddle and ball rental",
      "price": "Paddle 40 CZK each, ball 10 CZK",
      "czk": 90,
      "per": "group",
      "estimate": false,
      "note": "2 paddles (80 CZK) + 1 ball (10 CZK), from the official price list"
    },
    {
      "id": "buy-sat-pingpong-3",
      "date": "2026-12-19",
      "stop": "sat-pingpong",
      "title": "Taxi Palladium → Infinit Step (Bolt/Liftago)",
      "price": "~230–380 CZK per ride (estimate)",
      "czk": 300,
      "per": "group",
      "estimate": true,
      "note": "About 6 km by road, ~15 min. Check the in-app quote: Saturday-before-Christmas traffic may push it up."
    },
    {
      "id": "buy-sat-wellness",
      "date": "2026-12-19",
      "stop": "sat-wellness",
      "title": "Infinit Step wellness, Sat 120 min",
      "price": "620 CZK adult (570 CZK student)",
      "czk": 620,
      "per": "person",
      "estimate": false,
      "note": "620 CZK each. Adam may pay 570 CZK if his student card is accepted (unclear)."
    },
    {
      "id": "buy-sat-home",
      "date": "2026-12-19",
      "stop": "sat-home",
      "title": "Taxi Infinit Step → home (Bolt/Liftago)",
      "price": "~200–300 CZK per car (estimate)",
      "czk": 250,
      "per": "group",
      "estimate": true,
      "note": "About 6 km, 15–20 min. Check the in-app quote; tram 8 costs 36 CZK each."
    },
    {
      "id": "buy-tue-airport",
      "date": "2026-12-22",
      "stop": "tue-airport",
      "title": "Taxi to the airport (Liftago/Bolt)",
      "price": "about 500–700 CZK per car (app quote)",
      "czk": 600,
      "per": "group",
      "estimate": true,
      "note": "Fixed price shown in the app before booking; top of the range at rush hour"
    },
    {
      "id": "buy-sun-veggie-2",
      "date": "2026-12-20",
      "stop": "sun-veggie",
      "title": "Lunch at Veggie Vánoce stalls",
      "price": "~300 CZK per person (main + hot drink, estimate)",
      "czk": 300,
      "per": "person",
      "estimate": true,
      "note": "Gal and Adam both eat here. Stall prices aren't published: mains ~150–250 CZK, hot drinks ~70–120 CZK"
    },
    {
      "id": "buy-sun-3some",
      "date": "2026-12-20",
      "stop": "sun-3some",
      "title": "Vintage clothes at 3SOME (optional)",
      "price": "Priced per item; no price list online (reviews say prices are high)",
      "czk": null,
      "per": "person",
      "estimate": true,
      "note": "Optional shopping. The sale floor downstairs is the cheaper section; cards accepted per OSM."
    },
    {
      "id": "buy-sun-k12",
      "date": "2026-12-20",
      "stop": "sun-k12",
      "title": "K12 all-you-can-eat BBQ + wok + sushi (Adam)",
      "price": "799 CZK Mon–Thu; Sunday may cost more, budget up to ~900 CZK",
      "czk": 799,
      "per": "person",
      "people": 1,
      "estimate": true,
      "note": "Weekend price may be higher; confirm by phone"
    },
    {
      "id": "buy-sun-k12-2",
      "date": "2026-12-20",
      "stop": "sun-k12",
      "title": "Drink at K12 (Adam)",
      "price": "~80 CZK (estimate)",
      "czk": 80,
      "per": "person",
      "people": 1,
      "estimate": true,
      "note": "Not included in the buffet"
    },
    {
      "id": "buy-sun-lucerna",
      "date": "2026-12-20",
      "stop": "sun-lucerna",
      "title": "Coffee or tea at Kavárna Lucerna (Gal, optional)",
      "price": "~90 CZK (estimate)",
      "czk": 90,
      "per": "person",
      "people": 1,
      "estimate": true,
      "note": "Only if time allows"
    },
    {
      "id": "buy-sun-mucha",
      "date": "2026-12-20",
      "stop": "sun-mucha",
      "title": "Mucha Foundation Art Museum entry",
      "price": "350 CZK adult (250 CZK student)",
      "czk": 350,
      "per": "person",
      "estimate": false,
      "note": "350 CZK each. Student 250 CZK if Adam's card is accepted (unclear)."
    },
    {
      "id": "buy-sun-skate",
      "date": "2026-12-20",
      "stop": "sun-skate",
      "title": "Skating entry, Wenceslas Square rink",
      "price": "200 CZK per person (2 h)",
      "czk": 200,
      "per": "person",
      "estimate": false,
      "note": "No student rate; same price for both"
    },
    {
      "id": "buy-sun-skate-2",
      "date": "2026-12-20",
      "stop": "sun-skate",
      "title": "Skate rental",
      "price": "150 CZK per person (2 h)",
      "czk": 150,
      "per": "person",
      "estimate": false,
      "note": "Deposit not published; bring ID"
    },
    {
      "id": "buy-sun-skate-3",
      "date": "2026-12-20",
      "stop": "sun-skate",
      "title": "Locker box (optional)",
      "price": "50 CZK per box (2 h)",
      "czk": 50,
      "per": "group",
      "estimate": false,
      "note": "For shoes and bags; ask whether both pairs fit in one box"
    },
    {
      "id": "buy-sun-market",
      "date": "2026-12-20",
      "stop": "sun-market",
      "title": "Hot drinks at the market",
      "price": "About 100 CZK each (mulled wine or punch); hot apple about 70–100 CZK",
      "czk": 100,
      "per": "person",
      "estimate": true,
      "note": "One drink each. A cup deposit may be added if the drink comes in a returnable mug (see tips)."
    },
    {
      "id": "buy-sun-linh",
      "date": "2026-12-20",
      "stop": "sun-linh",
      "title": "Dinner at Linh",
      "price": "About 400 CZK per person (main + drink), plus about 10% tip",
      "czk": 400,
      "per": "person",
      "estimate": true,
      "note": "A main is 225–305 CZK and a drink 98–165 CZK. A shared starter adds about 145 CZK."
    },
    {
      "id": "buy-sun-linh-2",
      "date": "2026-12-20",
      "stop": "sun-linh",
      "title": "Taxi Wenceslas Square → Linh (Bolt/Liftago)",
      "price": "About 150–250 CZK per ride (estimate)",
      "czk": 200,
      "per": "group",
      "estimate": true,
      "note": "Check the in-app quote; Sunday-evening demand before Christmas can push it up. Metro alternative: 36 CZK each."
    },
    {
      "id": "buy-pid",
      "date": null,
      "stop": null,
      "title": "PID tram tickets (Lítačka app), when you ride",
      "price": "30 min 36 CZK, 90 min 46 CZK, 24 h 140 CZK",
      "czk": 36,
      "per": "person",
      "estimate": true,
      "note": "Sunday's tram 26 + 17 to Mánes is one 30-min ticket each."
    }
  ],
  "tips": [
    {
      "title": "Getting around",
      "items": [
        "PID Lítačka app: 30 min 36 CZK, 90 min 46 CZK, 24 h 140 CZK. Activate before boarding and show the QR code to inspectors.",
        "Tram lines 5, 23 and 35 change route from 19 Dec. Check the PID app or idos.cz on the day.",
        "Tram 8 runs direct between Dlouhá třída / Náměstí Republiky and Balabenka, 5 min from Infinit Step."
      ]
    },
    {
      "title": "Taxis",
      "items": [
        "Bolt, Liftago or Uber: order through the app, never hail on the street. The price shows before you book.",
        "From a busy square, set the pickup on a side street (e.g. Jindřišská by Wenceslas Square) so the driver can stop.",
        "Airport: pre-book on Monday evening (Liftago up to 30 days ahead, or Uber Reserve)."
      ]
    },
    {
      "title": "Money and cash",
      "items": [
        "Speculum Alchemiae is cash only, and small vintage and antique shops may be too. Carry a few hundred CZK.",
        "When a card terminal or ATM offers shekels or euros, choose CZK.",
        "Market drinks in a ceramic mug carry a deposit (záloha). Return the mug to get it back.",
        "Don't change CZK back at the airport: spend coins and small notes, or part-pay a bill in cash."
      ]
    },
    {
      "title": "Vegan",
      "phrase": {
        "cz": "Je to veganské?",
        "en": "Is it vegan?",
        "say": "yeh toh VEH-gahn-skeh"
      },
      "items": [
        "Máte ovesné mléko? (Do you have oat milk?)",
        "Veganskou verzi, prosím (the vegan version, please). At Koko some dishes are only vegan on request.",
        "At Christmas markets, hot apple (horký mošt) is the safe vegan pick."
      ],
      "places": [
        {
          "name": "Maitrea",
          "where": "Týnská ulička 6",
          "note": "vegetarian, vegan dishes marked V; Sat from 12:00",
          "maps": "Maitrea, Týnská ulička 6, Prague"
        },
        {
          "name": "Linh",
          "where": "Mánesova 7, Vinohrady",
          "note": "fully vegan Vietnamese",
          "maps": "Linh Not Just A Restaurant, Mánesova 7, Prague"
        },
        {
          "name": "Koko Organic",
          "where": "Biskupská 5",
          "note": "vegetarian and vegan; ask for the vegan version",
          "maps": "Koko Organic, Biskupská 5, Prague"
        },
        {
          "name": "Lehká hlava",
          "where": "Boršov 2",
          "note": "vegetarian, many vegan dishes; book ahead",
          "maps": "Lehká hlava, Boršov 2, Prague"
        },
        {
          "name": "Dhaba Beas",
          "where": "Palladium, level +2",
          "note": "vegetarian and vegan buffet",
          "maps": "Dhaba Beas Palladium, Prague"
        }
      ]
    },
    {
      "title": "Saunas",
      "items": [
        "Czech saunas are textile-free: sit on the sheet you're given. Swimsuits are for the pools only.",
        "Infinit Step charges from the turnstile, 5 CZK per extra minute, so watch the clock."
      ]
    },
    {
      "title": "Jewish Quarter",
      "items": [
        "One 'Prague Jewish Town' ticket (600 CZK) covers the Old-New, Pinkas + cemetery, Spanish and Maisel, one entry per site.",
        "Men cover their heads in the cemetery and synagogues: a warm hat counts, or borrow a kippah.",
        "No bags over 30 L and no food or drink inside, not even takeaway coffee."
      ]
    },
    {
      "title": "Tax-free",
      "items": [
        "Over 2,000 CZK incl. VAT in one shop on one day. Ask before paying and show your physical passport. Antique and second-hand shops often can't do it.",
        "At T1: the kiosk in the departure hall before bag drop (goods in the cabin bag), then the refund at Interchange. EUR cash has a fee; a card refund avoids it.",
        "Antiques: ask whether the item needs a Czech export certificate before you pay."
      ]
    },
    {
      "title": "Flight day",
      "items": [
        "Leave the apartment 4 h before departure: roadworks on the airport road, staffed passport booths for Israeli passports (no e-gates), and the tax-free claim.",
        "T1 liquids: max 100 ml each in one 1-litre bag.",
        "Pocket knives (e.g. a Mikov souvenir) go in checked luggage."
      ]
    },
    {
      "title": "Emergency",
      "items": [
        "112 for police, ambulance and fire, anywhere in the EU."
      ]
    }
  ]
};
