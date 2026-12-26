/* Entry point — admin dashboard (admin.html). Redirects to login without a session. */
(function (S) {
  "use strict";
  if (!new S.models.AuthModel().user) {
    window.location.replace(S.config.routes.login);
    return;
  }
  new S.controllers.DashboardController({ role: "admin" }).init();
})(window.Seismic);
