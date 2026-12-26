/* Entry point — public dashboard (index.html). */
(function (S) {
  "use strict";
  new S.controllers.DashboardController({ role: "public" }).init();
})(window.Seismic);
