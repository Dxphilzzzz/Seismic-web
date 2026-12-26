/*
 * OverviewView — live output, connection and last-update summary card.
 */
(function (S) {
  "use strict";

  class OverviewView extends S.core.View {
    render({ live, isConnected, lastUpdate }) {
      this.setText("live", live ? live.magnitude.toFixed(3) : "-");
      this.setText("connection", isConnected ? "Live" : "Offline");
      this.$('[data-bind="connection"]').dataset.state = isConnected ? "live" : "offline";
      this.setText("updated", lastUpdate ? lastUpdate.toLocaleTimeString() : "Waiting for readings");
    }
  }

  S.views.OverviewView = OverviewView;
})(window.Seismic);
