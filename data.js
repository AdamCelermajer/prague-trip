/*
  Trip data. Edit this file to change the plan; the app reads everything from here.

  Stop fields
    id        unique, stable string (done/not-done state is saved under it)
    time      "HH:MM" 24 h, Prague time. Used for sorting and the Now / Next card.
    label     optional text shown instead of the time (e.g. "Evening")
    optional  true for optional stops (shown with an "Optional" tag)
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
    todo      "things to do" bullets
    vegan     note for Gal (optional)
    info      hours / price / booking lines (optional)
    photos    Wikimedia Commons search text for the photo strip
    cat       Commons category used if the search fails (optional)
    wiki      English Wikipedia article whose images are a last fallback (optional)
    maps      text for "Open in Google Maps"
    flight    true for the airport stop: its time is your flight time minus 3 h
*/

window.TRIP = {
  "timezone": "Europe/Prague",
  "home": {
    "name": "Residence Masná",
    "address": "Masná 1059/5, Old Town, Prague 1",
    "lat": 50.08945,
    "lng": 14.42369,
    "maps": "Masná 1059/5, 110 00 Praha 1"
  },
  "days": [
    {
      "date": "2026-12-18",
      "tab": "Fri 18",
      "title": "Jewish Quarter & Klementinum",
      "note": "Everything today is a short walk from the apartment. Buy the Jewish Museum tickets online before you go.",
      "stops": [
        {
          "id": "fri-oldnew",
          "time": "09:30",
          "name": "Old-New Synagogue",
          "address": "Červená, 110 00 Praha 1 (Josefov), opposite the Jewish Town Hall",
          "district": "Praha 1",
          "lat": 50.08997,
          "lng": 14.41852,
          "mode": "walk",
          "summary": "Europe's oldest active synagogue (c. 1270), Golem legend. Fri hours 9:00–15:15.",
          "todo": [
            "Look up at the Gothic double nave: six bays with unusual five-ribbed vaults, built around 1270 by masons from the royal workshop.",
            "Before entering the hall, see the tympanum over the portal: twelve vines and grape clusters, read as the twelve tribes of Israel.",
            "Find the red banner of Prague's Jews (Star of David, Jewish hat), granted by Ferdinand III for helping defend Prague in the Thirty Years' War.",
            "Look for the Maharal's (Rabbi Loew's) seat, and the small wall openings through which women followed the service.",
            "Outside, spot the iron rungs to the attic, where legend says the Golem lies; the attic is closed to visitors."
          ],
          "info": [
            "Open 9:00–15:15 today (closes early for Shabbat). Ticket sales end 30 min before closing.",
            "One 'Prague Jewish Town' ticket: 600 CZK per adult (1,200 CZK for two), valid 3 opening days, each site once.",
            "It covers the Old-New, Pinkas + Old Jewish Cemetery, Spanish, Maisel and Klausen synagogues.",
            "No ticket desk at the Old-New: buy online tonight (jewishmuseum.cz, Tickets, pick 18 Dec) and keep the e-ticket on your phone.",
            "Or buy on the way at the Visitor Centre, Maiselova 15, corner of Široká (from 9:00, 1 min from the synagogue). CZK, EUR or card.",
            "Other museum sites Fri 9:00–16:30. Ceremonial Hall closed until 2027; Klausen only partly open.",
            "Security frame and bag check at entry. No bags over 30 L, no food or drinks, no left-luggage.",
            "Men cover their heads (kippahs offered); shoulders covered. Nine steps down at the entrance, not step-free.",
            "Photos for personal use are fine: no flash, tripod or selfie stick.",
            "Hebrew audio guide 290 CZK, at the Visitor Centre or the Pinkas Synagogue entrance (not at the Old-New)."
          ],
          "photos": "Old-New Synagogue Prague",
          "cat": "Old New Synagogue",
          "wiki": "Old New Synagogue",
          "maps": "Old New Synagogue, Červená, 110 00 Josefov, Prague",
          "getThere": "From the apartment: walk 6 min (about 470 m) west to Široká, then up Pařížská to Červená. Via Maiselova and the Visitor Centre (no. 15): 7 min."
        },
        {
          "id": "fri-pinkas",
          "time": "10:15",
          "name": "Pinkas Synagogue",
          "address": "Široká 23/3, 110 00 Praha 1 (Josefov)",
          "district": "Praha 1",
          "lat": 50.08906,
          "lng": 14.41738,
          "mode": "walk",
          "summary": "Shoah memorial: ~80,000 names on the walls; Terezín children's drawings upstairs",
          "todo": [
            "Walk the main hall: about 80,000 names of Jews from Bohemia and Moravia, grouped by home town, each with birth and death or deportation dates.",
            "Look at the sides of the Holy Ark, which list the ghettos and death camps. A digital kiosk lets you search for a name.",
            "Go up to the first floor for the Terezín children's drawings (1942–1944), from Friedl Dicker-Brandeis's secret art classes. Allow about 20 minutes.",
            "See both floors before stepping out to the cemetery: each site admits you once per ticket, and the cemetery path doesn't lead back.",
            "It's a memorial: keep your voice low and don't touch the walls with the names."
          ],
          "photos": "Pinkas Synagogue Prague",
          "cat": "Pinkas Synagogue",
          "wiki": "Pinkas Synagogue",
          "maps": "Pinkas Synagogue, Široká 3, Prague",
          "getThere": "From Old-New Synagogue: walk 3 min, south on Maiselova, then right into Široká; the gate is at Široká 3",
          "info": [
            "Fri 18 Dec: 9:00–16:30; ticket sales end 16:00. Closed Sat 19 Dec.",
            "Adult 600 CZK, one ticket for all Jewish Museum sites. Each site can be entered once.",
            "Security bag check at the entrance; no bags over 30 L, no food or drinks inside.",
            "Interior not wheelchair accessible; stairs up to the drawings on the first floor.",
            "Card or cash at the desk: not stated officially (unverified). Buying online avoids the question.",
            "Photos are fine for personal use, but no flash, tripod or selfie stick."
          ]
        },
        {
          "id": "fri-cemetery",
          "time": "10:45",
          "name": "Old Jewish Cemetery",
          "address": "Entry via Pinkas Synagogue, Široká 3, 110 00 Praha 1; exit onto U Starého hřbitova",
          "district": "Praha 1",
          "lat": 50.08957,
          "lng": 14.41678,
          "mode": "walk",
          "summary": "Layered gravestones (1439–1787) and Rabbi Loew's tomb; one-way path, about 30 min",
          "todo": [
            "Follow the marked one-way path from the Pinkas courtyard, about 30 min. About 12,000 stones from 1439–1787 stand over graves up to 12 layers deep.",
            "Find the Maharal's (Rabbi Loew's) Renaissance tomb with a lion relief, in the route's northern part near the Ceremonial Hall (no. 8 on the plan).",
            "Leave a pebble or a folded wish note, as visitors do. Bring the pebble from outside: nothing may be taken from the cemetery.",
            "Look for Avigdor Kara's stone (1439, the oldest dated) and David Gans's small pointed stone near the Pinkas wall.",
            "You exit onto U Starého hřbitova by the Klausen Synagogue (on your ticket, partly open). The Ceremonial Hall next to it is closed until 2027."
          ],
          "photos": "Old Jewish Cemetery Prague",
          "wiki": "Old Jewish Cemetery, Prague",
          "maps": "Old Jewish Cemetery, Široká 3, Prague",
          "getThere": "From Pinkas Synagogue: walk 1 min; the cemetery gate is at the back of the Pinkas courtyard",
          "info": [
            "Fri 18 Dec: 9:00–16:30; the only way in is through the Pinkas Synagogue courtyard.",
            "Included in the 600 CZK Jewish Museum ticket; one entry per ticket.",
            "Men must cover their heads: a warm hat is fine, or borrow a kippah at the entrance.",
            "Designated route only. The paths are narrow and uneven and can be slippery or icy in December, so wear shoes with good grip.",
            "Not accessible from Pinkas for limited mobility; step-free access only at the exit gate on U Starého hřbitova.",
            "No food or drinks (not even a takeaway coffee); personal photos are fine without a tripod or selfie stick."
          ],
          "cat": "Jewish cemetery Prague-Josefov"
        },
        {
          "id": "fri-spanish",
          "time": "11:30",
          "name": "Spanish Synagogue",
          "address": "Vězeňská 1, 110 00 Praha 1",
          "district": "Praha 1",
          "lat": 50.0902,
          "lng": 14.42099,
          "mode": "walk",
          "summary": "Gilded Moorish hall, Czech Jewish history exhibition, Kafka statue outside",
          "todo": [
            "Look up at the gilded Moorish-style stucco decoration of the main hall, made in 1882–83.",
            "See the exhibition 'Jews in the Bohemian Lands, 19th–20th Centuries', from Joseph II's reforms to after the Second World War.",
            "Go up to the gallery (a lift is available): the exhibition continues there, with a view down into the hall.",
            "Finish in the 1935 winter prayer room upstairs, where the exhibition ends.",
            "Outside, find Jaroslav Róna's 2003 Kafka statue at the Dušní/Vězeňská corner, between the synagogue and the Church of the Holy Spirit."
          ],
          "info": [
            "Fri 18 Dec: open 9:00–16:30. Closed Saturdays.",
            "No extra ticket: show the Jewish Museum ticket (600 CZK adult) bought at the first site.",
            "Platform lift to the upper floors; ticket office, shop and toilets on site.",
            "Photos allowed without flash or tripod.",
            "30 min is enough for the hall and a quick look at the exhibition; allow 45 min to read it properly."
          ],
          "photos": "Spanish Synagogue Prague interior",
          "cat": "Spanish Synagogue in Prague",
          "wiki": "Spanish Synagogue (Prague)",
          "maps": "Spanish Synagogue, Vězeňská 1, Prague",
          "getThere": "From the Old Jewish Cemetery exit (Klausen Synagogue): walk 5 min (about 350 m) east via Červená and Široká to Dušní/Vězeňská"
        },
        {
          "id": "fri-cinolter",
          "time": "12:00",
          "name": "Antique Cinolter",
          "address": "Maiselova 57/9, 110 00 Praha 1 – Josefov",
          "district": "Praha 1",
          "lat": 50.08885,
          "lng": 14.41832,
          "mode": "walk",
          "summary": "Antique jewellery and gem specialist: Bohemian garnets, silver, run by a gemologist",
          "todo": [
            "Ask to see the traditional Bohemian garnet jewellery and the antique rings and brooches, the shop's speciality.",
            "Browse the other antiques too: silver sets, glass, porcelain, clocks and watches.",
            "Use the shop's advice service on buying precious stones: ask about each piece's age, metal and where the stones come from.",
            "Ask for a receipt that names the stone, metal and approximate age of the piece."
          ],
          "info": [
            "Fri 18 Dec: open 10:00–19:00 (some listings say from 9:30).",
            "No prices published. It's a specialist fine-jewellery dealer, so set a budget first.",
            "Card or cash: unverified. Bring a card and some CZK.",
            "Phone +420 222 319 816; website antiquesprague.cz.",
            "Czech garnet (pyrope) stones are small, mostly 1–7 mm. New Czech garnet jewellery comes with a certificate and a 'G' mark."
          ],
          "photos": "Maiselova Praha",
          "maps": "Antique Cinolter, Maiselova 9, Prague",
          "getThere": "From the Spanish Synagogue: walk 4 min (about 280 m) west along Široká, then left into Maiselova"
        },
        {
          "id": "fri-maitrea",
          "time": "12:30",
          "name": "Maitrea",
          "address": "Týnská ulička 1064/6, 110 00 Praha 1",
          "district": "Praha 1",
          "lat": 50.08839,
          "lng": 14.42245,
          "mode": "walk",
          "summary": "Vegetarian lunch behind Týn Church; most dishes vegan and marked V on the menu",
          "todo": [
            "Friday's daily menu (posted for 18 Dec): teriyaki stir-fry with tempeh and jasmine rice, 175 CZK.",
            "From the main menu, Thai yellow curry (375 CZK) and udon with peanut-ginger sauce and tempeh (375 CZK) are marked vegan.",
            "Adam: goulash on dark beer with 'nemaso' (meat substitute) and Karlovy Vary dumplings, 355 CZK.",
            "Share the vegan dessert: plum-apple chia pudding (175 CZK) or Dubai tart (215 CZK).",
            "Notice the feng shui interior over two floors; it's the sister restaurant of Lehká hláva."
          ],
          "vegan": "The menu marks vegan dishes with 'V'. Good picks: Thai yellow curry (375 CZK, also gluten-free), udon with tempeh (375), Asian wok with seitan (365), poké with baked tofu (325), Tom Yum soup with kimchi (325), hummus (185). Goulash and the Maitrea burger can be made vegan on request. The daily menu isn't V-marked: Friday's corn soup lists milk (allergen 7), so skip it; the teriyaki tempeh stir-fry lists no milk or egg, but confirm. The falafel wrap special has a yogurt dip: ask if it's plant-based.",
          "photos": "Týnská ulička",
          "cat": "Týnská ulička",
          "maps": "Maitrea, Týnská ulička 6, Prague",
          "getThere": "From Antiques Cinolter: walk 6 min via náměstí Franze Kafky and across Old Town Square into Týnská ulička",
          "info": [
            "Fri 18 Dec: 11:30–23:00; limited kitchen 16:00–17:30",
            "Daily menu main 175 CZK; soup 65 CZK, or +45 CZK with a main",
            "Booking: online (free, 90-min slot) or +420 221 711 631",
            "Card payment: unverified",
            "Closed 24 Dec; open 25–26 Dec 12:00–23:00"
          ]
        },
        {
          "id": "fri-rest",
          "time": "13:30",
          "name": "Rest at the apartment (Residence Masná)",
          "district": "Praha 1",
          "home": true,
          "mode": "walk",
          "summary": "Warm up and rest at the apartment, 3 min from Maitrea",
          "todo": [
            "Warm up, charge phones and drop any shopping.",
            "If not done yet, call Art Deco Galerie (+420 602 315 729) to confirm a 14:45 visit.",
            "Leave by 14:35: Art Deco Galerie is an 8-min walk via Old Town Square and Malé náměstí."
          ],
          "address": "Masná 1059/5, 110 00 Praha 1 – Staré Město",
          "getThere": "From Maitrea: walk 3 min (about 230 m) north via Týnská ulička to Masná",
          "photos": "Staré Město Masná",
          "cat": "Masná (Prague)",
          "maps": "Residence Masná, Masná 5, Prague"
        },
        {
          "id": "fri-artdeco",
          "time": "14:45",
          "name": "Art Deco Galerie",
          "address": "Michalská 435/21, 110 00 Praha 1 – Staré Město",
          "district": "Praha 1",
          "lat": 50.0858,
          "lng": 14.41983,
          "mode": "walk",
          "summary": "Antique Art Deco jewellery and applied art; visits by appointment, so call ahead",
          "todo": [
            "Call ahead: the gallery's site says weekday visits are by phone or email arrangement only.",
            "See antique jewellery with diamonds and gemstones from the Art Deco era and the 19th–20th centuries, plus Czech garnets.",
            "Ask what else is in stock: prague.eu lists silver, bronzes, porcelain, clocks, lamps, mirrors and glass.",
            "Ask about their online auctions on LiveBid.cz; the 26th ran on 26 Nov 2026."
          ],
          "photos": "Michalská Praha",
          "maps": "Art Deco Galerie, Michalská 21, Prague",
          "getThere": "From the apartment: walk 8 min via Old Town Square, Malé náměstí and Michalská",
          "info": [
            "Fri 18 Dec: by appointment (+420 602 315 729 / +420 606 904 604)",
            "Closed Saturday and Sunday",
            "Older listing hours: Mon–Fri 11:00–13:00, 14:00–17:00",
            "Card or cash: unverified"
          ],
          "cat": "Michalská (Prague)"
        },
        {
          "id": "fri-antikmucha",
          "time": "15:05",
          "name": "Antik Mucha",
          "address": "Liliová 246/12 (corner of Řetězová), 110 00 Praha 1 – Staré Město",
          "district": "Praha 1",
          "lat": 50.08522,
          "lng": 14.41649,
          "mode": "walk",
          "summary": "Small antique shop beside Klementinum: early-20th-century antiques and collectibles",
          "todo": [
            "Browse early-20th-century antiques and collectibles: porcelain figures, tableware and small decorative pieces.",
            "Ask the owner, Petr Mucha, about pieces from the 1900s to 1930s, the shop's focus.",
            "Short on time? Come back after the Klementinum tour; the shop is 3–4 min away and open until 18:00."
          ],
          "info": [
            "Fri 18 Dec: open until 18:00 (opens 10:00 or 12:00, sources differ)",
            "Closed Sundays (Yelp)",
            "Phone +420 222 221 523 or +420 602 316 285",
            "Card or cash: unverified"
          ],
          "photos": "Liliová Praha",
          "maps": "Antik Mucha, Liliová 12, Prague",
          "getThere": "From Art Deco Galerie: walk 4 min via Jilská, Husova and Řetězová to Liliová",
          "cat": "Liliová (Prague)"
        },
        {
          "id": "fri-klementinum",
          "time": "16:00",
          "name": "Klementinum: Baroque Library and Astronomical Tower tour",
          "address": "Mariánské náměstí 190/5, 110 00 Praha 1",
          "district": "Praha 1",
          "lat": 50.08702,
          "lng": 14.4172,
          "mode": "walk",
          "summary": "Tours on the hour. Sold out online on 17 Dec: watch for returns or try the box office.",
          "todo": [
            "Look into the Baroque Library Hall from the doorway (you can't walk in): frescoed ceiling, about 27,000 old volumes and historic globes.",
            "In the Meridian Hall, once a giant camera obscura, a taut string marked true noon; two original mural quadrants are set in the walls.",
            "Climb 172 steps (there's no lift) to the tower's balcony at 52 m for a view over Old Town's roofs.",
            "Arrive 10–15 minutes early. The meeting point is inside, by the Mirror Chapel, and the courtyards are confusing at first.",
            "No tickets? Plan B: the Old Town Hall tower on Old Town Square (9:00–20:00, 350 CZK, lift +100 CZK), a 4-min walk, same rooftop view and no stairs."
          ],
          "info": [
            "Fri 18 Dec: complex 8:00–21:00; tours on the hour 10:00–18:00 (none at 14:00 or 15:30).",
            "All online slots for 18 Dec were sold out when checked on 17 Dec at 22:50. Slots stay sold out through 3 Jan.",
            "Adult 380 CZK, youth 16–26 300 CZK; the 8:00 English tour is 50% off.",
            "Prague City Tourism is the only official seller (its ticket offices and ColosseumTicket). Tickets bought elsewhere may not be valid.",
            "About 45 min, up to 25 people, in Czech or English (the language shows when you click Tickets).",
            "172 steps and no lift. Enter at Mariánské náměstí 5 or Karlova 1, then go to the Mirror Chapel."
          ],
          "photos": "Clementinum baroque library hall",
          "wiki": "Clementinum",
          "maps": "Klementinum, Mariánské náměstí 5, Prague",
          "getThere": "From Art Deco Galerie (Michalská 21): walk 5 min via Jilská and Husova to the Mariánské náměstí gate. From Antik Mucha (Liliová 12): walk 2 min to the Karlova 1 gate.",
          "cat": "Baroque library hall of Clementinum"
        },
        {
          "id": "fri-market",
          "time": "17:30",
          "label": "Evening",
          "name": "Old Town Square Christmas market",
          "address": "Staroměstské náměstí, 110 00 Praha 1",
          "district": "Praha 1",
          "lat": 50.08745,
          "lng": 14.42097,
          "mode": "walk",
          "summary": "Tree light show on the half hour, Astronomical Clock on the hour, mulled wine and crafts",
          "todo": [
            "Watch the tree light show, set to music from the fairy-tale film 'Three Wishes for Cinderella', at 17:30 (repeats 18:30–21:30).",
            "Walk to the Astronomical Clock on the Old Town Hall for the apostles at 18:00. Get there 10 minutes early for a spot.",
            "On stage Fri 18 Dec: youth wind orchestra and choir from Hronov until 17:45, then the Milevsko children's choir 18:00–19:00.",
            "Browse the craft stalls: hand-blown glass ornaments, carved wooden decorations, nativity scenes and beeswax candles. Watch the blacksmith at work.",
            "Warm up with svařák (mulled wine, 100 CZK). The Prague ham is sold by weight, so ask for the total before they cut it."
          ],
          "photos": "Old Town Square Christmas market Prague",
          "cat": "2023 Christmas market at Staroměstské náměstí in Prague",
          "wiki": "Old Town Square",
          "maps": "Old Town Square Christmas Market, Staroměstské náměstí, Prague",
          "getThere": "From Klementinum (Mariánské náměstí gate): walk 4 min via Linhartská and Malé náměstí, which brings you out at the Astronomical Clock.",
          "vegan": "Vegan choice here is thin. Best bets: hot apple juice (horký mošt), plain potato spirals if a stall has them (ask what's in the seasoning) and roasted chestnuts if you spot them. Gal can have svařák, though whether the wine itself is vegan can't be checked. Corn: ask for no butter. Avoid trdelník (dough with egg, butter and milk), medovina (honey), hot chocolate, langoš with cheese, lokše (usually spread with butter or goose fat) and bramboráky (usually contain egg). Plan a proper vegan meal elsewhere.",
          "info": [
            "Fri 18 Dec: stalls 10:00–22:00; free entry.",
            "Tree light show: 16:30, 17:30, 18:30, 19:30, 20:30, 21:30.",
            "Astronomical Clock: the apostles appear every hour from 8:00 to 23:00, so 18:00, 19:00 and later in the evening.",
            "2026 prices: mulled wine 100 CZK, grilled sausage 180 CZK.",
            "Most stalls take cards. Carry some CZK cash too; there's an ATM on the square.",
            "Busiest at show times. Keep bags zipped and in front of you."
          ]
        }
      ]
    },
    {
      "date": "2026-12-19",
      "tab": "Sat 19",
      "title": "Castle, the easy way",
      "note": "The tram does the climb; it's downhill from the castle. Jewish Museum sites are closed today.",
      "stops": [
        {
          "id": "sat-tram",
          "time": "09:55",
          "name": "Tram to Pražský hrad (tram 15, then 22)",
          "address": "Pražský hrad tram stop, Mariánské hradby (corner of U Prašného mostu), 119 00 Praha 1 – Hradčany",
          "district": "Praha 1",
          "lat": 50.09333,
          "lng": 14.39851,
          "mode": "tram",
          "summary": "Tram 15 two stops to Malostranská, change to 22 up to the castle (about 20 min)",
          "todo": [
            "Buy tickets in the PID Lítačka app (one each) and activate before boarding; a ticket becomes valid 1 minute after activation.",
            "9:55: walk 5 min along Dlouhá to the Dlouhá třída stop, platform B. Take the 10:03 tram 15 towards Sídliště Barrandov.",
            "Ride 2 stops (5 min) to Malostranská. Get off and cross about 65 m to platform B, the uphill side.",
            "Board tram 22 towards Bílá Hora or Vypich, or 23 towards Královka; not 22 to Hostivař. Ride 2 stops (5 min) to Pražský hrad.",
            "Get off, turn left along U Prašného mostu over the Powder Bridge: 5 min to the North Gate (random bag checks) and Second Courtyard."
          ],
          "photos": "incategory:\"Pražský_hrad_(tram_stop)\"",
          "cat": "Pražský hrad (tram stop)",
          "maps": "Pražský hrad tram stop, Mariánské hradby, Prague",
          "getThere": "From the apartment: walk 5 min to Dlouhá třída (platform B), tram 15 → Malostranská (5 min), cross to platform B, tram 22 → Pražský hrad (5 min); e.g. 10:03 → 10:15",
          "info": [
            "Example times on Sat 19 Dec: tram 15 at 10:03 from Dlouhá třída, change at 10:08, tram 22 at 10:10, at Pražský hrad 10:15",
            "Tram 15 every 12–13 min on Saturday morning; trams 22 + 23 up to the castle every 3–4 min combined",
            "Tickets: 24-hour 140 CZK, 30-min 36 CZK, 90-min 46 CZK (app prices from 1 Jan 2026); show the QR code to inspectors",
            "App tickets: activate now or set a start time; must be active before boarding; valid 1 minute after activation; can't be cancelled",
            "Castle grounds open 6:00–22:00; police do random bag checks at the gates; no large luggage",
            "No planned tram works on lines 15, 22 or 23 at the castle for 19 Dec (PID notices checked 17 Dec)"
          ]
        },
        {
          "id": "sat-castle",
          "time": "10:15",
          "name": "Prague Castle: St. Vitus Cathedral, Old Royal Palace, St. George's Basilica, Golden Lane",
          "address": "St. Vitus Cathedral, III. nádvoří 48/2, 119 00 Praha 1 – Hradčany",
          "district": "Praha 1",
          "lat": 50.09081,
          "lng": 14.39963,
          "mode": "walk",
          "summary": "St. Vitus, Old Royal Palace, St. George's, Golden Lane on one 450 CZK ticket; brisk 90 min",
          "todo": [
            "St. Vitus first (10:25–10:55): Mucha's stained-glass window, third chapel on the left; St. Wenceslas Chapel's jewelled walls from its doorway.",
            "Walk round the choir past the Royal Mausoleum to the silver tomb of St. John of Nepomuk, then cross the Third Courtyard to the palace.",
            "Old Royal Palace (10:55–11:10): Vladislav Hall's ribbed vault and the city view from its south gallery; exit down the Riders' Staircase.",
            "St. George's Basilica (5 min), right where the palace lets you out: austere Romanesque nave with tombs of Přemyslid princes.",
            "Golden Lane (11:15–11:30): tiny painted houses and Kafka's No. 22. Leave by 11:30: the guard change is a 10-min walk back west."
          ],
          "info": [
            "Sat 19 Dec: buildings open from 9:00 (closing 16:00 or 17:00 depending on the source; you're done by 11:30).",
            "Ticket: Main circuit (once called Circuit B) 450 CZK adult, valid 2 days, one entry per building; covers all four sites. Buy online to skip the desk.",
            "Ticket desks: Information Centres in the 2nd and 3rd Courtyards, daily 9:00–17:00.",
            "No walk-through frames since 2023, only random bag checks; knives and pyrotechnics are banned.",
            "You need a ticket even for the cathedral nave: the free zone has been closed for building work since October 2023.",
            "Daliborka Tower at the end of Golden Lane is temporarily closed.",
            "Warm-up stop: Lobkowicz Palace café, Jiřská 3, daily 10:00–18:00, next to the Golden Lane exit."
          ],
          "photos": "Prague Castle St Vitus Cathedral",
          "cat": "Prague Castle",
          "wiki": "Prague Castle",
          "maps": "St. Vitus Cathedral, III. nádvoří 48/2, Prague",
          "getThere": "From tram stop Pražský hrad: walk 7 min over the Powder Bridge, through the north gate to the 2nd Courtyard (ticket desk), then through the passage to the cathedral's west front",
          "vegan": "Only warm-up spot checked: Lobkowicz Palace café (Jiřská 3). Nothing on its menu is marked vegan and no plant milk is listed, so Gal should stick to espresso/Americano (90 CZK), Dilmah tea (95 CZK) or fresh orange juice (110 CZK). Skip the hot chocolate and cappuccino (milk). Save lunch for Vegan's Prague."
        },
        {
          "id": "sat-guard",
          "time": "12:00",
          "name": "Changing of the guard (noon ceremony), First Courtyard",
          "address": "1. nádvoří (First Courtyard), Pražský hrad, 119 00 Praha 1 – Hradčany",
          "district": "Praha 1",
          "lat": 50.08978,
          "lng": 14.39844,
          "mode": "walk",
          "summary": "Noon guard change with fanfare and flag in the First Courtyard; free, about 15 min",
          "todo": [
            "Be in the First Courtyard facing Matthias Gate by 11:45. You see more from here than through the railings on Hradčanské náměstí.",
            "At 12:00 the Castle Guard band plays a fanfare, the new guard marches in through Matthias Gate and the flag is exchanged.",
            "Look up at Matthias Gate (1614), named after Emperor Matthias, and Plečnik's tall flagpoles beside it.",
            "On the way out, see the Wrestling Titans statues on the Gate of Giants and the sentries in their striped boxes.",
            "Then leave through the Gate of Giants, turn left across the square and walk down Ke Hradu to Nerudova for lunch."
          ],
          "photos": "changing of the guard Prague Castle",
          "cat": "Prague Castle Guard",
          "maps": "Matthias Gate, Prague Castle, Prague",
          "getThere": "From Golden Lane: walk about 10 min (600–650 m) west via Jiřská, St George's Square and the Third and Second Courtyards, then through Matthias Gate into the First Courtyard",
          "info": [
            "Daily at 12:00, Sat 19 Dec included. hrad.cz lists no cancellation (checked 17 Dec 2026).",
            "Free, no ticket. Lasts about 15 min. Come at 11:40–11:45 for a front spot.",
            "The small hourly sentry swaps (on the hour, Gate of Giants and Powder Bridge gate) take about 2 min and have no music or flag.",
            "Outdoors on open stone paving with no shelter. Dress for about 30 min of standing in the cold.",
            "To lunch: about 5 min down Ke Hradu, a short, steep cobbled street with no steps. It is slippery when wet or icy."
          ],
          "wiki": "Prague Castle Guard"
        },
        {
          "id": "sat-lunch",
          "time": "12:45",
          "name": "Vegan's Prague",
          "address": "Nerudova 221/36, 118 00 Praha 1 (Malá Strana)",
          "district": "Praha 1",
          "lat": 50.08852,
          "lng": 14.39825,
          "mode": "walk",
          "summary": "Fully vegan Czech classics (goulash, svíčková) up the stairs on Nerudova",
          "todo": [
            "Order the vegan svíčková: creamy sauce with a no-beef slice, cranberries and bread dumplings, 358 CZK.",
            "Or the goulash with sauerkraut, soy chunks, pulses and bread dumplings, 358 CZK.",
            "Something different: their dumpling stuffed with no-beef and smoked tempeh, with red cabbage and fried onions, 368 CZK.",
            "Portions are big: share the soup of the day (108 CZK), then plum-jam dumplings with cinnamon crumbs (198 CZK).",
            "Ask for a window table; from the top floor you look over the Malá Strana roofs towards the castle."
          ],
          "vegan": "Everything on the menu is vegan, so Gal can order anything without asking about butter, cream or egg. The best picks are the svíčková, goulash, stuffed dumpling and plum dumplings. Adam gets the same Czech classics.",
          "photos": "Nerudova street Prague",
          "cat": "Nerudova (Prague)",
          "maps": "Vegan's Prague, Nerudova 36, Prague",
          "getThere": "From the First Courtyard: walk out across Hradčanské náměstí, down the Ke Hradu ramp, then left down Nerudova to No. 36, about 7 min",
          "info": [
            "Sat 19 Dec: open 11:30–21:30.",
            "Book: vegansprague.cz/menu/booking, +420 735 171 313 or vegansprague@gmail.com.",
            "Mains 358–368 CZK; soup 108 CZK; desserts 168–198 CZK.",
            "Cards and mobile pay accepted; the card terminal may ask for a tip (optional, about 10% is usual).",
            "About 3 flights of narrow, winding stairs to the top floor; no lift."
          ]
        },
        {
          "id": "sat-home",
          "time": "14:00",
          "name": "Home: Residence Masná (rest)",
          "district": "Praha 1",
          "home": true,
          "mode": "tram",
          "summary": "Tram 15 from Malostranské náměstí to Dlouhá třída, then rest at the apartment",
          "todo": [
            "Walk about 6 min down Nerudova to the Malostranské náměstí tram stop; the cobbles are steep and can be slippery.",
            "Take tram 15 towards Olšanské hřbitovy, 3 stops (Malostranská, Čechův most) to Dlouhá třída, about 7 min, no change.",
            "From Dlouhá třída walk about 5 min west along Dlouhá, then left into Masná to No. 5.",
            "Buy a 30-min ticket each (36 CZK) in the PID Lítačka app before you board.",
            "Rest until about 15:30, then walk to Charles Bridge for the 16:00 sunset."
          ],
          "address": "Masná 1059/5, 110 00 Praha 1 (Old Town)",
          "getThere": "From Vegan's Prague: walk 6 min to Malostranské náměstí, then tram 15 (towards Olšanské hřbitovy) to Dlouhá třída, ~7 min, then walk 5 min. Or Bolt/Liftago from Malostranské náměstí, ~12 min, ~130–220 CZK",
          "info": [
            "Tram 15 runs direct; check the next departure in the PID Lítačka app (Saturday frequency unverified).",
            "Ticket: 30 min, 36 CZK in the PID Lítačka app (39 CZK paper).",
            "Taxi: Bolt or Liftago from Malostranské náměstí, about 10–15 min, roughly 130–220 CZK (estimate; the app shows a fixed price first).",
            "Cars can only leave Nerudova uphill, so meet the taxi at Malostranské náměstí, not at No. 36."
          ],
          "photos": "Masná 5 Prague",
          "cat": "Masná (Prague)",
          "maps": "Masná 1059/5, Prague"
        },
        {
          "id": "sat-bridge",
          "time": "15:45",
          "name": "Charles Bridge at dusk",
          "address": "Karlův most, 110 00 Praha 1",
          "district": "Praha 1",
          "lat": 50.08664,
          "lng": 14.4103,
          "mode": "walk",
          "summary": "Dusk on Charles Bridge: afterglow over Petřín, castle view, St John of Nepomuk",
          "todo": [
            "Look left (south-west) over the river for the afterglow above Petřín hill. The sun sets at 16:01 but slips behind the hill around 15:10.",
            "Look right (north-west) for Prague Castle and St Vitus above Malá Strana. The bridge lamps come on around 16:10; blue hour lasts until about 16:40.",
            "St John of Nepomuk: 8th statue on your right from the Old Town end (bronze, 1683). Rub the shiny reliefs; tradition says you'll return.",
            "A few steps before it, a small cross with five stars on the right-hand parapet marks where, by legend, he was thrown into the river.",
            "3rd statue on the right, the Crucifix: its gilded Hebrew inscription was imposed in 1696, paid for by a Jewish leader accused of blasphemy."
          ],
          "photos": "Charles Bridge Prague Castle dusk",
          "cat": "Charles Bridge at night",
          "wiki": "Charles Bridge",
          "maps": "Statue of St. John of Nepomuk, Charles Bridge, Prague",
          "getThere": "From the apartment: walk 16 min (1.2 km) via Dlouhá, Old Town Square, Platnéřská and Křižovnická to the Old Town Bridge Tower, then 240 m onto the bridge. Karlova is the other way, but it's packed in Advent.",
          "info": [
            "Bridge: open 24 h, free, pedestrians only.",
            "Sunset 16:01 at 233° (south-west), well left of the castle; civil twilight ends 16:39.",
            "At 15:45 the sun is already behind Petřín (my terrain calculation): expect a glowing sky, not the sun on the horizon.",
            "Lamps come on around 16:10 (estimate from the city's lighting times). Stay until about 16:30 for the blue hour.",
            "Optional: Old Town Bridge Tower, 10:00–19:30, adult 250 CZK, 138 steps, no lift. Best raised view along the bridge to the castle.",
            "Busy and pickpocket-prone at dusk in Advent: zip bags, keep phones in front pockets.",
            "No costumed lamplighter this Advent: it moved to 9–31 Jan 2027."
          ]
        }
      ]
    },
    {
      "date": "2026-12-20",
      "tab": "Sun 20",
      "title": "Vegan Christmas market + vintage",
      "note": "Slow start, Veggie Vánoce for lunch, vintage in the afternoon, skating in the evening.",
      "stops": [
        {
          "id": "sun-morning",
          "time": "10:00",
          "optional": true,
          "name": "Slow morning",
          "district": "Praha 1",
          "mode": "walk",
          "summary": "Sleep in. Veggie Vánoce opens at 10:00; aim to be there by 11:00.",
          "todo": [
            "Coffee nearby: Venue, Havelská 4 (7 min, from 8:00) has vegan bowls and oat milk. Bakeshop, Kozí 1 (2 min, from 7:00) is mostly butter pastries.",
            "Bric a Brac doesn't open until 10:30–11:00, so it's on Monday's shop loop instead (it's open daily).",
            "Leave about 10:35 for Veggie Vánoce: tram 23 from Dlouhá třída, or a 10-min Bolt."
          ],
          "photos": "Masná Praha",
          "cat": "Masná (Prague)",
          "home": true,
          "vegan": "Venue (Havelská 4) lists a vegan breakfast bowl and smoothie bowl; ask for the vegan version and oat milk (partly verified)."
        },
        {
          "id": "sun-veggie",
          "time": "11:00",
          "name": "Veggie Vánoce at Galerie Mánes",
          "address": "Masarykovo nábřeží 250/1, 110 00 Praha 1",
          "district": "Praha 1",
          "lat": 50.0775,
          "lng": 14.41411,
          "mode": "tram",
          "summary": "Free all-vegan Christmas market, talks and tastings in Galerie Mánes; lunch here",
          "todo": [
            "Browse the vegan Christmas market: refreshments, gifts and local plant-based products, indoors in the gallery that spans the river arm.",
            "Have lunch early, around 11:00–11:45, before the midday crowd builds; everything on sale is vegan.",
            "Catch a talk, cooking demo or tasting from the all-day programme; check the times on veggievanoce.cz or Instagram @veggie_naplavka.",
            "Look in on 'Cinema for Animals', a new all-day screening of documentaries about animals.",
            "Outside, see the Šítek water tower (1591) with its onion dome next to Otakar Novotný's 1930 functionalist Mánes building."
          ],
          "vegan": "The whole market is vegan, so Gal can order anything without checking ingredients. The organiser hadn't published a list of stalls or dishes as of 17 Dec. Check Instagram @veggie_naplavka on the morning to plan lunch.",
          "info": [
            "Sun 20 Dec: 10:00–18:00, indoors",
            "Entry free (Eventland lists 0 CZK; the 2025 edition was free; the organiser's site doesn't state a fee)",
            "Food and gifts are paid at each stall; card vs cash isn't verified, so carry some CZK",
            "Busy at lunchtime: the organiser has cited about 5,000 visitors a day for this Christmas edition",
            "The Plant-based 2026 conference runs alongside it the same day (listed 10:00–19:00)"
          ],
          "photos": "Mánes Šítkovský mlýn",
          "wiki": "Mánes Union of Fine Arts",
          "maps": "Galerie Mánes, Masarykovo nábřeží 250/1, Prague",
          "getThere": "From the apartment: walk 5 min to Dlouhá třída, then take tram 23 (platform A) direct to Národní divadlo, ~12 min. Walk 7 min south along the river. Or walk 11 min to Staroměstská and take tram 17 three stops to Jiráskovo náměstí (5 min), then walk 2 min. Bolt/Liftago: ~10 min, ~150–250 CZK (estimate).",
          "cat": "Mánes - Šítkovský mlýn"
        },
        {
          "id": "sun-dancing",
          "time": "13:15",
          "name": "Dancing House (Glass Bar rooftop)",
          "address": "Jiráskovo náměstí 1981/6, 120 00 Praha 2 (riverside facade on Rašínovo nábřeží)",
          "district": "Praha 2",
          "lat": 50.07538,
          "lng": 14.41399,
          "mode": "walk",
          "summary": "Gehry & Milunić's 'Fred and Ginger' building; drink at the top-floor Glass Bar",
          "todo": [
            "Look at the two towers from the riverside corner: the glass tower ('Ginger') leans into the stone one ('Fred'). Milunić and Gehry, completed 1996.",
            "Take the lift up to the Glass Bar (a few stairs at the end), order at the bar first, then buy the roof terrace ticket there.",
            "From the roof deck beside the steel-mesh dome (nicknamed 'Medusa'): Prague Castle, the National Theatre, Petřín and the Vltava.",
            "Story: the corner house here was destroyed by a US bombing raid in February 1945; Václav Havel lived next door and backed the project.",
            "The building turns 30 in 2026; the ground-floor café (8:30–18:30) is a warm fallback if the terrace is too windy."
          ],
          "photos": "Dancing House Prague",
          "cat": "Dancing House",
          "wiki": "Dancing House",
          "maps": "Glass Bar, Dancing House, Jiráskovo náměstí 6, Prague",
          "getThere": "From Galerie Mánes: walk 3–4 min south along the riverbank (Masarykovo → Rašínovo nábřeží), crossing at the Jiráskovo náměstí lights",
          "vegan": "Glass Bar menu lists no plant milk; ask 'Máte ovesné mléko?' (oat milk?). If not: espresso, Americano or espresso tonic, tea, fresh juice or ZON lemonade. Skip hot chocolate, cake and Piña Colada (cream).",
          "info": [
            "Sun 20 Dec: Glass Bar 10:00–22:00; gallery 9:00–20:00",
            "Order at the bar first; terrace ticket 150 CZK, about half price with a drink",
            "Outdoor deck is small and exposed; winter opening unverified, ask at the bar before paying",
            "Gallery 230 CZK: Jiřina Bohdalová retrospective (Czech actress), not architecture; gallery not step-free",
            "Lift most of the way, then a short flight of stairs to the bar",
            "Cards: unverified"
          ]
        },
        {
          "id": "sun-3some",
          "time": "14:00",
          "name": "3SOME Vintage Store",
          "address": "Ostrovní 142/20, 110 00 Praha 1 – Nové Město",
          "district": "Praha 1",
          "lat": 50.08062,
          "lng": 14.41704,
          "mode": "walk",
          "summary": "Two-floor vintage clothing shop for men and women, sale section downstairs",
          "todo": [
            "Browse the main floor: curated men's and women's vintage, from premium labels to pre-owned band and artist pieces.",
            "Go downstairs to the sale section: the best place for bargains, since prices upstairs run high.",
            "Retro football shirts turn up here; check the crest and stitching, because fakes circulate.",
            "Ask if a seasonal sale is on; the shop has run 30–40% off promotions before."
          ],
          "info": [
            "Sun 20 Dec: open 11:00–18:00. The plan's 12:00–19:00 is the Mon–Sat schedule.",
            "Two floors: main shop at street level, sale section in the basement down a flight of stairs.",
            "Prices are mid to high for vintage (one 2025 review calls them very high); the sale floor is cheaper.",
            "Card or cash: unverified. Most Prague shops take cards; carry some CZK just in case.",
            "Phone +420 731 899 992. Instagram @3some.cz is active (posts up to 16 Dec 2026)."
          ],
          "photos": "Ostrovní Prague",
          "maps": "3SOME Vintage Store, Ostrovní 20, Prague",
          "getThere": "From Dancing House: walk 10 min (750 m) north through the side streets (Vojtěšská, Pštrossova) to Ostrovní. A tram wouldn't be faster.",
          "cat": "Ostrovní (Prague)"
        },
        {
          "id": "sun-home",
          "time": "15:30",
          "name": "Home: Residence Masná (rest)",
          "district": "Praha 1",
          "home": true,
          "mode": "taxi",
          "summary": "Bolt home (about 10 min) and rest; tram 6 from Lazarská is the cheap backup",
          "todo": [
            "Order a Bolt or Liftago to Masná 5 from inside the shop; the app shows a fixed price before you book.",
            "Wait indoors until the app says the driver is close; it's cold.",
            "Backup: walk 5 min to Lazarská, tram 6 towards Nádraží Holešovice, 6 stops to Dlouhá třída (9 min).",
            "From Dlouhá třída, walk about 6 min via Dlouhá and Masná to the apartment.",
            "Rest until about 16:30, then HipStar (3 min away) or the evening skating."
          ],
          "address": "Masná 1059/5, 110 00 Praha 1 – Staré Město",
          "getThere": "From 3SOME: Bolt/Liftago, ~10 min, ~150–250 CZK (estimate). Backup: walk 5 min to Lazarská, tram 6 → Dlouhá třída (9 min), then walk 6 min",
          "info": [
            "Bolt/Liftago: about 2.1 km via the riverside, 8–15 min in pre-Christmas Sunday traffic; roughly 150–250 CZK (estimate, rates not verified).",
            "Tram 6 (IDOS, Sun 20 Dec): Lazarská 15:43 → Dlouhá třída 15:52, next at 15:55; about every 12 min.",
            "By tram, door to door is about 25 min: 5 min walk, the wait, 9 min ride, 6 min walk.",
            "No direct tram from Národní třída. Metro B Národní třída → Náměstí Republiky (2 stops, 3 min), then about 7 min on foot, also works.",
            "Buy PID tickets in the PID Lítačka app before boarding."
          ],
          "photos": "Masná Prague",
          "cat": "Masná (Prague)",
          "maps": "Residence Masná, Masná 5, Prague"
        },
        {
          "id": "sun-hipstar",
          "time": "16:30",
          "optional": true,
          "name": "HipStar retro-vintage store",
          "address": "Štupartská 641/3, 110 00 Praha 1",
          "district": "Praha 1",
          "lat": 50.08771,
          "lng": 14.42367,
          "mode": "walk",
          "summary": "Retro-vintage clothes behind Týn Church: leather jackets, Carhartt, vintage denim",
          "todo": [
            "Start with the leather and sheepskin-lined jackets, the section reviewers rate as the best in Prague.",
            "Check the Carhartt and The North Face jackets and coats: warm, wearable picks for the cold week.",
            "Dig through vintage denim, including Evisu jeans, plus retro sweatshirts and patterned shirts.",
            "Try things on and check zips, linings and seams before paying; prices are fair for the centre."
          ],
          "info": [
            "Sun 20 Dec: 13:00–19:00 (Google listing); one older source says closed Sundays, so check first.",
            "Closed Mondays.",
            "Phone +420 724 255 035; Instagram @hipstar_shop, Facebook HipStarPraha.",
            "Card vs cash unverified: carry some CZK.",
            "Mostly menswear and unisex pieces."
          ],
          "photos": "Štupartská Praha",
          "maps": "HipStar retro-vintage store, Štupartská 3, Prague",
          "getThere": "From the apartment: walk 3 min via Masná and Malá Štupartská, past St James' Church"
        },
        {
          "id": "sun-skate",
          "time": "17:30",
          "label": "Evening",
          "name": "Ice skating at Na Františku",
          "address": "Kozí 1103/18, 110 00 Praha 1",
          "district": "Praha 1",
          "lat": 50.09225,
          "lng": 14.42231,
          "mode": "walk",
          "summary": "Outdoor rink by St Agnes Convent; public session 15:45–19:15, walk-in",
          "todo": [
            "Skate the 15:45–19:15 public session. Resurfacing at 19:15 ends it, so arrive by about 18:00 for a good hour on the ice.",
            "Rent skates at the counter. Helmets and beginner skating frames ('hrazdičky') can also be rented if either of you is unsteady.",
            "Warm up in the heated tent and café by the ice; change shoes in the heated changing room.",
            "The 13th-century Convent of St Agnes is right next door; Café Anežka in its courtyard is a calm spot to warm up afterwards."
          ],
          "photos": "Na Františku hřiště",
          "maps": "Sportovní areál Na Františku, Kozí 18, Prague",
          "getThere": "From HipStar: walk 9 min via Masná, Dlouhá and Kozí. From the apartment: walk 6 min via Dlouhá and Kozí",
          "vegan": "Café Anežka (Anežská 12, 2 min walk, Sun 9:00–22:00) offers vegan dishes such as vegan pancakes and the soup of the day; ask for plant milk ('rostlinné mléko') in coffee. At the rink café, tea (čaj) is the safe hot drink. Skip hot chocolate (usually cow's milk) and vaječný punč (egg punch).",
          "info": [
            "Sun 20 Dec: public skating 9:30–11:45, 12:00–15:30, 15:45–19:15",
            "Resurfacing 19:15–19:45, then the ice is privately reserved",
            "Entry about 150 CZK, skate rental about 130 CZK (check at the till)",
            "Deposit unverified: bring 500 CZK in cash and a passport just in case",
            "Card payment unverified; carry cash as a backup",
            "Walk-in, no booking. iSport is only for private ice hire and Prague 1 residents",
            "Open-air, lit rink (40 × 20 m); heated changing room and heated tent",
            "Gloves: no official rule found; wear them anyway (cold, falls)",
            "Lockers unverified; keep valuables on you",
            "Outdoor ice: check nafrantisku.isportsystem.cz on the day for rain or thaw closures"
          ]
        }
      ]
    },
    {
      "date": "2026-12-21",
      "tab": "Mon 21",
      "title": "Light day + vintage & antique loop",
      "note": "Buy a 24-hour ticket: it covers the trams and the Petřín funicular. Shops after lunch are all near the apartment.",
      "stops": [
        {
          "id": "mon-funicular",
          "time": "10:30",
          "name": "Petřín funicular (Újezd lower station)",
          "address": "U Lanové dráhy, off Újezd, 118 00 Praha 1 – Malá Strana",
          "district": "Praha 1",
          "lat": 50.08265,
          "lng": 14.40354,
          "mode": "tram",
          "summary": "Tram 15 to Újezd, then the new funicular up Petřín (about 4 min, every 10 min)",
          "todo": [
            "Before leaving, buy a 24 h ticket (140 CZK) in the PID Lítačka app. It covers both tram rides and the funicular up and down.",
            "Ride in the new cars that started running in September 2026. Look for Michal Škapa's mural at the renovated Újezd station.",
            "Stand at the downhill end of the car for views back over Malá Strana and the river as it climbs.",
            "Stay on to the top stop, Petřín. Nebozízek is a middle stop that is served only on the way up."
          ],
          "info": [
            "Mon 21 Dec: 7:00–22:15, every 10 min. The ride takes about 4 min. Stops: Újezd, Nebozízek, Petřín.",
            "Single ride 90 CZK in the PID Lítačka app, 100 CZK otherwise. 30- and 90-min tram tickets are not valid on the funicular.",
            "The 24 h ticket (140 CZK app / 150 CZK paper) and the 72 h ticket are valid with no extra fare.",
            "An app ticket must already be valid when you enter the station area, so buy it a few minutes before.",
            "Children under 15 and adults over 65 ride free. The stations are not fully step-free yet; upgrades are planned by 2030."
          ],
          "photos": "Petřín funicular Újezd",
          "cat": "Petřín Funicular",
          "wiki": "Petřín funicular",
          "maps": "Lanová dráha na Petřín, Újezd, Praha 1",
          "getThere": "From the apartment: walk 5 min to Dlouhá třída (on Revoluční). Take tram 15 towards Kotlářka to Újezd: 11 min, every 10 min, no change (e.g. 10:06 → 10:17). Walk 2 min back north along Újezd and turn left into U Lanové dráhy."
        },
        {
          "id": "mon-tower",
          "time": "11:00",
          "name": "Petřín Lookout Tower and Mirror Maze",
          "address": "Petřínské sady 633, 118 00 Praha 1 – Malá Strana",
          "district": "Praha 1",
          "lat": 50.08352,
          "lng": 14.39509,
          "mode": "walk",
          "summary": "Climb Petřín's mini Eiffel Tower (299 steps or lift), then the mirror maze",
          "todo": [
            "Climb 299 steps, or take the lift (+150 CZK), to the 51 m cabin. On clear days you see across most of Bohemia.",
            "Built for the 1891 Jubilee Exhibition as a 1:5 copy of the Eiffel Tower. Its top is at the same altitude as the real one.",
            "Mirror maze: walk the mirror labyrinth, see the 1648 diorama of Praguers fighting Swedes on Charles Bridge, then the distorting mirrors.",
            "Reach the ticket desk before 11:00. The 50% morning discount makes both sights cheaper than the 300 CZK combo."
          ],
          "photos": "Petřín Lookout Tower",
          "cat": "Petřínská rozhledna",
          "wiki": "Petřín Lookout Tower",
          "maps": "Petřín Lookout Tower, Petřínské sady 633, Prague",
          "getThere": "From the funicular top station (Petřín): walk about 5 min (~300 m), gently uphill, following signs to 'Rozhledna'. The mirror maze is on the way, 80 m before the tower.",
          "info": [
            "Mon 21 Dec: tower 10:00–18:00; mirror maze 10:00–18:00.",
            "Tower 250 CZK (youth 16–26: 200 CZK). Lift +150 CZK, up to the 51 m cabin.",
            "Mirror maze 150 CZK. Tower + maze combo 300 CZK.",
            "Morning discount: 50% off entry at both in the first hour after opening (10:00–11:00).",
            "299 steps to the top, climbed on open-air stairs, so dress warmly. Card or cash: unverified."
          ]
        },
        {
          "id": "mon-lunch",
          "time": "12:30",
          "name": "Loving Hut (Černá labuť)",
          "address": "Na Poříčí 1067/25, 110 00 Praha 1",
          "district": "Praha 1",
          "lat": 50.09007,
          "lng": 14.43426,
          "mode": "tram",
          "summary": "All-vegan buffet lunch by weight, tram 15 from Újezd, 5 min from Náměstí Republiky",
          "todo": [
            "Fill a plate at the hot buffet and pay by weight at the till; everything is vegan, so Gal can take anything.",
            "Desserts and drinks are priced separately from the buffet; check the counter before paying.",
            "Plan about 45 min: it's a quick self-service lunch, leaving time for the 13:30 vintage and antique loop.",
            "Trash Vintage (Soukenická 27, from 13:00) is about 4 min away, so the shop loop could start there and end near the apartment."
          ],
          "vegan": "Loving Hut is fully vegan, so Gal can choose freely from the buffet. Alternative: Maitrea (Týnská ulička 6) is vegetarian, with 23 dishes marked V, e.g. Thai yellow curry 375 CZK, udon noodles 375 CZK, Asian wok 365 CZK, root vegetable bourguignon 345 CZK and healthy poké with roasted tofu 325 CZK. Maitrea's daily menu (soup 65 CZK, main 175 CZK) isn't marked V, so ask before ordering it.",
          "photos": "Černá labuť Praha",
          "maps": "Loving Hut, Na Poříčí 25, Prague",
          "getThere": "From Petřín Tower: walk 4 min to the funicular top station, funicular to Újezd (4 min, every 10 min), walk 3 min to Újezd tram stop B, then tram 15 to Náměstí Republiky (14 min) and walk 5 min along Na Poříčí",
          "info": [
            "Mon 21 Dec: 11:00–21:00 (official site).",
            "Self-service buffet by weight, about 26 CZK per 100 g per reviews (unverified).",
            "No booking needed. Phone +420 777 999 376.",
            "Card or cash: unverified, so carry some CZK.",
            "Alternative, Maitrea: Mon 11:30–23:00, closed only 24 Dec. Booking recommended online (ResDiary) or on +420 221 711 631."
          ]
        },
        {
          "id": "mon-trash",
          "time": "13:30",
          "name": "Trash Vintage Shop",
          "address": "Soukenická 2060/27, 110 00 Praha 1 (Nové Město)",
          "district": "Praha 1",
          "lat": 50.09153,
          "lng": 14.43124,
          "mode": "walk",
          "summary": "Premium vintage and Y2K pieces in the same building as Góvinda; opens 13:00",
          "todo": [
            "Hunt for colourful Y2K pieces; the shop bills itself as 'premium vintage/Y2K'.",
            "Check @trash_prague on Instagram before going for new stock and any Christmas-week changes.",
            "Look for the shop entrance at Soukenická 27; Góvinda restaurant shares the building."
          ],
          "photos": "Soukenická Praha",
          "maps": "Trash Vintage Shop, Soukenická 27, Prague",
          "getThere": "From Loving Hut: walk 4 min (about 300 m) along Na Poříčí, then into Soukenická to No. 27.",
          "info": [
            "Mon 21 Dec: 13:00–19:00",
            "Price level: 'premium vintage', so above thrift prices; exact prices unverified",
            "Card or cash: unverified"
          ],
          "cat": "Soukenická (Prague)"
        },
        {
          "id": "mon-vintageprague",
          "time": "13:55",
          "name": "The Vintage Prague",
          "address": "Truhlářská 1110/4, 110 00 Praha 1 (Nové Město); second branch at Truhlářská 1115/12",
          "district": "Praha 1",
          "lat": 50.0898,
          "lng": 14.42896,
          "mode": "walk",
          "summary": "Japan-sourced designer vintage: bags, labels, accessories; pricier",
          "todo": [
            "Browse the designer bags and labels; the shop says its speciality is vintage sourced from Japan.",
            "Pop into the second branch at Truhlářská 12, on the same street.",
            "Before paying for a bag, check serial or date code, logo placement, stitching, materials and hardware.",
            "Ask for any authenticity certificate: it should state brand, serial number, material, year and condition.",
            "A price far below the going rate is a red flag for a fake, even in a good shop."
          ],
          "photos": "Truhlářská Praha",
          "maps": "The Vintage Prague, Truhlářská 4, Prague",
          "getThere": "From Trash Vintage: walk 5 min (about 340 m) down Truhlářská to No. 4.",
          "info": [
            "Mon 21 Dec: 11:00–19:00",
            "Second branch: Truhlářská 1115/12, same street",
            "Price level: high for vintage (designer labels); a 2022 review calls it 'more on the expensive side'",
            "Card or cash: unverified",
            "Some guides still list Petrské nám. 1186/1 and Mon–Fri 10:00–18:00; the shop's Instagram is the newer source"
          ],
          "cat": "Truhlářská (Prague)"
        },
        {
          "id": "mon-youngdust",
          "time": "14:20",
          "name": "Young Dust Vintage Store",
          "address": "Benediktská 1006/12, 110 00 Praha 1 (Staré Město)",
          "district": "Praha 1",
          "lat": 50.09007,
          "lng": 14.42739,
          "mode": "walk",
          "summary": "Handpicked vintage streetwear: Levi's, retro sportswear, varsity jackets",
          "todo": [
            "Go through the jeans: guides single out its big jeans selection, Levi's included.",
            "Look for retro Nike, Adidas and Lacoste track jackets, varsity jackets and oversized vintage logo T-shirts.",
            "Check the upcycled collection and the small designer section.",
            "Most stock is unisex; the two friends who founded it are often in the shop and can help with sizes."
          ],
          "photos": "Benediktská Praha",
          "maps": "Young Dust Vintage Store, Benediktská 12, Prague",
          "getThere": "From The Vintage Prague: walk 3 min (about 220 m) via náměstí Republiky to Benediktská 12.",
          "info": [
            "Mon 21 Dec: open until 19:00 (opens 11:00–13:00 depending on source)",
            "Price level: calls itself 'premium vintage'; no prices published (unverified)",
            "Card or cash: unverified; carry a card and some CZK",
            "Phone +420 731 615 052"
          ]
        },
        {
          "id": "mon-konecny",
          "time": "14:45",
          "name": "Antique Pavel Konečný",
          "address": "Dlouhá 707/22, 110 00 Praha 1 (ground floor of the Hotel Antik building)",
          "district": "Praha 1",
          "lat": 50.0899,
          "lng": 14.42399,
          "mode": "walk",
          "summary": "Small antique shop next to the apartment: porcelain, glass and curios",
          "todo": [
            "Look through the porcelain and ceramics: coffee and tea sets, decorative plates, figures, vases and spa cups are what they deal in.",
            "Browse the small curiosities customers praise: old Christmas ornaments, postcards, pocket knives, toys, chess sets, paperweights.",
            "Ask for Czechoslovak-era ceramics by name; the website says 'from thimble to furniture', so it isn't a specialist ceramics shop.",
            "Check Instagram @antique_konecny beforehand for recent stock; the website gallery isn't kept up to date."
          ],
          "photos": "Dlouhá 22 Praha",
          "maps": "Starožitnosti Konečný, Dlouhá 22, Prague",
          "getThere": "From Young Dust: walk 4 min (about 300 m) west to Dlouhá 22.",
          "info": [
            "Mon 21 Dec: 10:00–18:00",
            "Free to browse",
            "Card payment unverified; bring cash as a backup",
            "Not VAT-registered (ARES), so no tax-free refund here",
            "Photos: no published rule found; ask first",
            "Phone +420 222 320 993; WhatsApp +420 606 102 716"
          ],
          "cat": "Dlouhá (Prague)"
        },
        {
          "id": "mon-bricabrac",
          "time": "15:10",
          "name": "Bric a Brac Antiques",
          "address": "Týnská 627/7, 110 00 Praha 1",
          "district": "Praha 1",
          "lat": 50.08804,
          "lng": 14.42293,
          "mode": "walk",
          "summary": "Crammed two-shop antique den; owner Miloš tells the story behind each object",
          "todo": [
            "Start in the small shop under the Týnská 7 archway: clocks, glassware, tin toys, cameras, signs, cutlery, coins and medals.",
            "Then find the larger shop across the courtyard (furniture, big pictures). A 'back in 5 minutes' sign usually means he's in the other one.",
            "Ask the owner, Miloš, about old musical instruments; they're listed among the stock, and he sometimes shows visitors his personal collection.",
            "Haggling is normal: offer what it's worth to you, ideally with cash in hand.",
            "Aisles are narrow and full of breakables, so go slowly with bags and bulky coats."
          ],
          "photos": "Týnská 7 Praha",
          "maps": "Bric a Brac Antiques, Týnská 7, Prague",
          "getThere": "From Konečný: walk 5 min (about 350 m) south past the apartment to the archway at Týnská 7.",
          "vegan": "The owner often offers tea, coffee and cookies. Plain tea or black coffee is fine for Gal; the cookies' ingredients are unknown, so skip them or ask.",
          "info": [
            "Mon 21 Dec: open; 11:00–18:00 (Google) or 10:30–18:30 (shop website)",
            "Free to browse",
            "Card payment unverified; bring cash for haggling",
            "Photos: no published rule found; ask before photographing",
            "Phone +420 222 326 484 or +420 606 873 955 (prague.eu)",
            "Narrow aisles packed with breakables"
          ],
          "cat": "Týnská (Prague)"
        },
        {
          "id": "mon-palladium",
          "time": "16:30",
          "name": "Palladium shopping centre",
          "address": "náměstí Republiky 1, 110 00 Praha 1",
          "district": "Praha 1",
          "lat": 50.08921,
          "lng": 14.4286,
          "mode": "walk",
          "summary": "Last-minute shopping, tax-free form at the till, flight snacks from Albert",
          "todo": [
            "Ask for a tax-free form before paying. It needs over 2,000 CZK incl. VAT in one shop on one day, ideally on one receipt.",
            "Give the shop the physical passport. Check the form has your name, home address and passport number, then sign it.",
            "Leave coats at the Christmas cloakroom on level -1 (12:00–20:00, 30 CZK per item, pay by card or phone).",
            "Buy flight snacks at the Albert supermarket on level -2 (7:00–22:00). Solid food is easiest to carry through security.",
            "Eat on level +2 (Tasty Garden). Dhaba Beas is a vegetarian and vegan buffet, open 11:00–21:00."
          ],
          "photos": "Palladium Praha",
          "cat": "Palladium (Prague)",
          "wiki": "Palladium (Prague)",
          "maps": "Palladium, náměstí Republiky 1, Prague",
          "getThere": "From Bric a Brac or the apartment: walk about 7 min (about 500 m) east via Celetná and the Powder Tower to náměstí Republiky.",
          "vegan": "Level +2: Dhaba Beas (11:00–21:00) is a vegetarian and vegan self-service buffet priced by weight. Ask staff which dishes are vegan, and skip paneer, raita and anything creamy. UGO Salaterie (8:00–22:00) has soups and salads; check the labels. For the flight, Albert on level -2 sells bread, fruit, nuts and crisps; 'veganské' on a label means vegan.",
          "info": [
            "Mon 21 Dec: shops 9:00–21:00, Albert 7:00–22:00, Delmart deli 8:00–22:00, Infokiosk 9:00–21:00",
            "Tax-free: over 2,000 CZK incl. VAT, same shop, same day; bring the physical passport",
            "Tax-free shops on Palladium's list include H&M, Marks & Spencer, Swarovski, Pandora, Sephora, Levi's and Tommy Hilfiger",
            "Shops may opt out of tax-free, so ask before you pay",
            "Christmas cloakroom, level -1: daily 12:00–20:00 until 23 Dec, 30 CZK per item",
            "The Infokiosk (floor 0, by the náměstí Republiky entrance) answers tax-free questions",
            "Christmas market stalls outside the main entrance on náměstí Republiky (open since 27 Nov)"
          ],
          "optional": true
        },
        {
          "id": "mon-pack",
          "time": "18:00",
          "label": "Evening",
          "name": "Pack at the apartment",
          "district": "Praha 1",
          "home": true,
          "mode": "walk",
          "summary": "Pack: tax-free goods in the cabin bag, liquids sorted, cash for the airport ride",
          "todo": [
            "Put tax-free goods, receipts, forms and both passports in the cabin bag. Customs at T1 may ask to see the unused goods.",
            "Liquids over 100 ml (alcohol, perfume, sauces) go in the checked bag. At T1 only 100 ml containers in one 1-litre bag are allowed.",
            "If a tax-free item must go in the checked bag, validate it at the T1 kiosk before bag drop.",
            "Check the Bolt or Liftago price for Tuesday's ride tonight. Keep about 800 CZK in cash as a backup.",
            "Spend the leftover coins and keep notes for the ride. The tax-free refund at Interchange can be paid in EUR."
          ],
          "address": "Residence Masná, Masná 1059/5, 110 00 Praha 1",
          "getThere": "From Palladium: walk about 7 min (about 500 m) west through the Old Town back to Masná.",
          "vegan": "Pack Gal's flight snacks in the cabin bag. Bread, fruit, nuts and crisps are fine; hummus, spreads and soy yoghurt count as liquids (100 ml max at T1).",
          "info": [
            "T1 security: liquids only in containers up to 100 ml, all in one resealable 1-litre bag",
            "Duty-free bought after security in a sealed airport bag (STEB) is allowed in the cabin",
            "Tax-free kiosks are only in the T1 departure hall; collect the refund at Interchange in T1",
            "Power banks and spare lithium batteries in the cabin bag only, max two spares up to 100 Wh",
            "Bolt and Liftago show the price in the app before you book; Liftago takes card or cash"
          ],
          "photos": "Masná Praha",
          "cat": "Masná (Prague)",
          "maps": "Masná 1059/5, Praha 1"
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
          "name": "Leave for the airport (Terminal 1)",
          "address": "Václav Havel Airport, Terminal 1 Departures, Aviatická, Praha 6",
          "district": "Praha 6",
          "lat": 50.10841,
          "lng": 14.26944,
          "mode": "taxi",
          "summary": "Leave 4 h before departure: roadworks, tax-free and passport queues.",
          "todo": [
            "Pre-book Liftago or Uber Reserve on Monday evening; Bolt on demand is the fallback. Masná is a narrow one-way street, so be at the door when the driver is 2 min away.",
            "Get dropped at T1 Departures, doors A or B. All of T1's public area is on one level.",
            "Tax-free first, before bag drop: scan each form at the VAT kiosks in the departure hall with passports, receipts and the goods to hand. Paper form or kiosk error: customs desk in the same hall (5:30–23:30).",
            "Collect the refund at the Interchange counter next to the kiosks: ask for EUR (a 49–400 CZK fee applies), or choose a card refund at the kiosk.",
            "Then check in. Israeli airlines usually start with a short security interview, so have bookings and hotel details ready.",
            "Passport control: Israeli passports use the staffed booths (no e-gates) with an EES face or fingerprint check. Security is at the gates."
          ],
          "photos": "Václav Havel Airport Prague Terminal 1",
          "wiki": "Václav Havel Airport Prague",
          "maps": "Terminal 1, Václav Havel Airport Prague",
          "leaveBefore": 240,
          "getThere": "From the apartment: Bolt, Liftago or Uber to 'Terminal 1 – Departures', about 30–40 min (45–60 this week with roadworks), roughly 500–700 CZK, shown in the app. Backup: metro A from Staroměstská to Nádraží Veleslavín, then trolleybus 59 to Terminál 1, about 50 min, 46 CZK each.",
          "info": [
            "All Prague–Tel Aviv flights (El Al, Arkia, Israir, Smartwings, Bluebird) use Terminal 1.",
            "Roadworks at the Aviatická/Lipská junction, 17 Dec 2026 – 30 Apr 2027: rush-hour queues on the airport road.",
            "Pre-Christmas passport queues for non-EU passports (airport notice, 8 Dec), and the airport advises extra time for VAT refunds.",
            "VAT kiosks and the Interchange counter are landside, about 00:15–23:45. Interchange airside also pays refunds, 7:00–21:00.",
            "T1 liquids: max 100 ml each in one 1-litre bag (T2's larger allowance doesn't apply).",
            "Forecast (issued 17 Dec): 3–5 °C, light rain, patchy fog early morning. Check your flight status that morning.",
            "Prayer room in T1, room 236b. Free Wi-Fi: 'Prague Airport WiFi Free'."
          ],
          "vegan": "Little confirmed vegan hot food at T1, so carry most of Gal's food: sandwiches, fruit, nuts (spreads and hummus count as liquids). Landside: Starbucks (6:30–22:30) has vegan options and oat milk ('ovesné mléko'); a 5-min walk to T2's public area gets you Billa (6:00–21:00) and Banh-mi-ba (tofu, no mayo). Airside: PAUL near Pier A (24 h); ask what's vegan. Pre-order a vegan meal (VGML) with the airline at least 24 h before the flight."
        }
      ]
    }
  ],
  "checklist": [
    {
      "id": "jewish-ticket",
      "text": "Tonight: buy 2 'Prague Jewish Town' tickets online (jewishmuseum.cz, pick 18 Dec, 600 CZK each). It includes the Old-New Synagogue, which sells no tickets itself."
    },
    {
      "id": "book-klementinum",
      "text": "Klementinum: Friday tours were sold out online on 17 Dec. Set a returns alert for the 16:00 tour (ColosseumTicket) or ask at the box office. Plan B: Old Town Hall tower."
    },
    {
      "id": "call-artdeco",
      "text": "Call Art Deco Galerie to book Fri 14:45 (visits by appointment): +420 602 315 729"
    },
    {
      "id": "book-vegans",
      "text": "Book Vegan's Prague for Sat 12:45: vegansprague.cz/menu/booking or +420 735 171 313"
    },
    {
      "id": "vgml",
      "text": "Order Gal's vegan meal (VGML) with the airline, at least 24 h before the flight"
    },
    {
      "id": "pid-24h",
      "text": "Buy 24-hour PID tickets in the PID Lítačka app on Sat and Sun (140 CZK each); 30-min singles (36 CZK) are cheaper if you ride fewer than 4 times"
    },
    {
      "id": "pid-mon",
      "text": "Mon: 24-hour PID ticket (140 CZK). It also covers the Petřín funicular, which 30/90-min tickets don't."
    },
    {
      "id": "cash",
      "text": "Cash for the skate deposit and small vintage shops (some are cash only); bring a passport to the rink too"
    },
    {
      "id": "airport-ride",
      "text": "Mon evening: pre-book the airport ride (Liftago or Uber Reserve) for 4 h before departure"
    },
    {
      "id": "passport",
      "text": "Passport + tax-free forms for the airport; tax-free goods in the cabin bag"
    }
  ],
  "tips": [
    {
      "title": "Getting around",
      "items": [
        "PID Lítačka app: 30 min 36 CZK, 90 min 46 CZK, 24 h 140 CZK. Activate before boarding (valid 1 minute after activation) and show the QR code to inspectors.",
        "Tram 22 = castle. From Dlouhá třída take tram 15 two stops to Malostranská and change to 22 (uphill platform).",
        "Tram 15 also runs direct from Dlouhá třída to Újezd (Petřín) and from Malostranské náměstí back home.",
        "The 24-hour ticket covers the Petřín funicular; 30- and 90-min tickets don't."
      ]
    },
    {
      "title": "Taxis",
      "items": [
        "Bolt, Liftago or Uber: order through the app, never hail on the street. The price is shown before you book, and all three take card.",
        "Pickup address: Masná 5, Prague 1. On Nerudova, meet the car at Malostranské náměstí (cars can only leave Nerudova uphill)."
      ]
    },
    {
      "title": "Money",
      "items": [
        "Cards work almost everywhere. When a terminal or ATM offers to charge you in shekels or euros, choose CZK.",
        "Cash: the skate rental deposit, small antique and vintage shops, and haggling at Bric a Brac.",
        "Tax-free: ask at the till before paying. Over 2,000 CZK incl. VAT, one shop, one day; the shop needs your physical passport.",
        "At the airport: VAT kiosk before bag drop (keep the goods in the cabin bag), then the refund at the Interchange counter (ask for EUR)."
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
        "Bez masa (no meat), bez mléka (no milk), bez vajec (no eggs). Ovesné mléko = oat milk.",
        "At Christmas markets: trdelník, bramboráky and lokše usually contain egg, butter or fat. Hot apple juice (horký mošt) is a safe warm drink."
      ],
      "places": [
        {
          "name": "Maitrea",
          "where": "Týnská ulička 6",
          "note": "vegetarian, vegan dishes marked V",
          "maps": "Maitrea, Týnská ulička 6, Prague"
        },
        {
          "name": "Loving Hut",
          "where": "Na Poříčí 25",
          "note": "vegan buffet by weight, near Palladium",
          "maps": "Loving Hut, Na Poříčí 25, Prague"
        },
        {
          "name": "Vegan's Prague",
          "where": "Nerudova 36",
          "note": "vegan Czech food, below the castle",
          "maps": "Vegan's Prague, Nerudova 36, Prague"
        },
        {
          "name": "Dhaba Beas",
          "where": "Palladium, level +2",
          "note": "vegetarian and vegan buffet",
          "maps": "Dhaba Beas Palladium, Prague"
        },
        {
          "name": "Krafin",
          "where": "Voroněžská 19, Vršovice",
          "note": "100% vegan bakery",
          "maps": "Krafin, Voroněžská 19, Prague"
        }
      ]
    },
    {
      "title": "Flight day",
      "items": [
        "Leave the apartment 4 h before departure: roadworks on the airport road until April 2027, staffed passport booths for Israeli passports, and the tax-free claim.",
        "Flights to Israel use Terminal 1: liquids max 100 ml each, in one 1-litre bag."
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
