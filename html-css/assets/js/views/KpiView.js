/*
 * KpiView — the KPI card strip. Cards that are not in the page markup
 * (the public page shows 4 of the 6) are skipped automatically.
 */
(function (S) {
  "use strict";

  const { Format } = S.utils;

  class KpiView extends S.core.View {
    render({ live, history, isConnected }, peak) {
      const last = history[0];

      this.#card("magnitude", { value: live ? live.magnitude.toFixed(3) : "-", status: live?.status });
      this.#card("intensity", { value: live?.status ?? "-", status: live?.status });
      this.#card("peak", { value: peak ? peak.toFixed(3) : "-" });
      this.#card("events", { value: String(history.length) });
      this.#card("lastEvent", {
        value: last ? Format.time(last.timestamp) : "-",
        sub: last ? Format.date(last.timestamp) : "No events",
      });
      this.#card("health", {
        value: isConnected ? "ONLINE" : "OFFLINE",
        sub: isConnected ? "Firebase connected" : "Connection lost",
        state: isConnected ? "online" : "offline",
      });
    }

    /** Update one card. Passing `status` (even undefined) makes it status-driven. */
    #card(id, fields) {
      const card = this.$(`[data-kpi="${id}"]`);
      if (!card) return;
      const { value, sub, status, state } = fields;
      S.core.View.fill(card, sub === undefined ? { value } : { value, sub });
      if ("status" in fields) {
        if (status) card.dataset.status = status;
        else delete card.dataset.status;
      }
      if (state) card.dataset.state = state;
    }
  }

  S.views.KpiView = KpiView;
})(window.Seismic);
