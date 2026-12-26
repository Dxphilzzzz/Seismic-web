/*
 * LoginView — admin sign-in form.
 */
(function (S) {
  "use strict";

  class LoginView extends S.core.View {
    constructor(root, { onSubmit }) {
      super(root);
      this.error = this.$('[data-bind="error"]');
      this.submitButton = this.$('[type="submit"]');

      this.root.addEventListener("submit", async (event) => {
        event.preventDefault();
        const { email, password } = Object.fromEntries(new FormData(this.root));
        this.showError(null);
        this.#setBusy(true);
        try {
          await onSubmit({ email, password });
        } finally {
          this.#setBusy(false);
        }
      });
    }

    showError(message) {
      this.error.hidden = !message;
      if (message) this.error.textContent = message;
    }

    #setBusy(busy) {
      this.submitButton.disabled = busy;
      this.submitButton.textContent = busy ? "Signing in..." : "Sign In";
    }
  }

  S.views.LoginView = LoginView;
})(window.Seismic);
