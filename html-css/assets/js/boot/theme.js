/*
 * Theme boot — loaded synchronously in <head> so the saved theme is applied
 * before first paint (no light→dark flash). Kept dependency-free on purpose;
 * the storage key mirrors config.storageKeys.prefs.
 */
(function () {
  "use strict";
  try {
    var prefs = JSON.parse(localStorage.getItem("seismic-prefs") || "{}");
    document.documentElement.dataset.theme = prefs.theme === "dark" ? "dark" : "light";
  } catch (error) {
    document.documentElement.dataset.theme = "light";
  }
})();
