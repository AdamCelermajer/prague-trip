/* app.js: boot order and glue. Modules talk through Trip.on / Trip.emit (see js/core.js). */
(function () {
  "use strict";
  const Trip = window.Trip;

  // Init each module; one failing module must not take the others down.
  for (const name of ["Shell", "Map", "Now", "Timeline", "Sheet", "Lists"]) {
    try {
      if (Trip[name] && typeof Trip[name].init === "function") Trip[name].init();
    } catch (err) {
      console.error(`[${name}] init failed`, err);
    }
  }

  Trip.setView("plan");
  Trip.selectDay(Trip.time.initialDate());

  // Offline support on https (and localhost for testing).
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch((err) => console.warn("SW registration failed", err));
    });
  }
})();
