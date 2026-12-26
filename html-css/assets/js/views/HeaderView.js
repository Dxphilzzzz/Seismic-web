/*
 * HeaderView — connection pill, clock, latest-reading time and the action
 * buttons (theme, download, logout). Buttons declare intent with
 * data-action; the controller supplies the handlers.
 */
(function (S) {
  "use strict";

  const { Format } = S.utils;

  class HeaderView extends S.core.View {
    constructor(root, actions = {}) {
      super(root);
      this.on("click", "[data-action]", (event, el) => actions[el.dataset.action]?.());
    }

    render({ isConnected, lastUpdate }) {
      this.$('[data-role="connection"]').dataset.state = isConnected ? "live" : "offline";
      this.setText("connection", isConnected ? "LIVE" : "OFFLINE");
      this.setText("latest", lastUpdate ? lastUpdate.toLocaleTimeString() : "Waiting for readings");
    }

    setClock(date) {
      this.setText("clock", `${Format.longDate(date)} · ${Format.time(date)}`);
    }

    setUser(email) {
      this.setText("user", email || "Admin");
    }
  }

  S.views.HeaderView = HeaderView;
})(window.Seismic);
