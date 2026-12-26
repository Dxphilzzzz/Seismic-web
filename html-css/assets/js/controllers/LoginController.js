/*
 * LoginController — signs the test admin in and redirects to the dashboard.
 */
(function (S) {
  "use strict";

  const { routes } = S.config;

  class LoginController {
    init() {
      this.auth = new S.models.AuthModel();
      if (this.auth.user) return window.location.replace(routes.admin);

      S.core.Icons.hydrate(document);
      this.view = new S.views.LoginView("#login-form", {
        onSubmit: ({ email, password }) => {
          try {
            this.auth.signIn(email, password);
            window.location.replace(routes.admin);
          } catch {
            this.view.showError("Invalid admin credentials. Check the email and password.");
          }
        },
      });
    }
  }

  S.controllers.LoginController = LoginController;
})(window.Seismic);
