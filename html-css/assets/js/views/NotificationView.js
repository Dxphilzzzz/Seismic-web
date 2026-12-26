/*
 * NotificationView — bell button with unreachable-sensor count and a
 * dropdown listing alert events. Closes on outside click or Escape.
 */
(function (S) {
  "use strict";

  const { View } = S.core;
  const { Format } = S.utils;

  class NotificationView extends View {
    constructor(root) {
      super(root);
      this.button = this.$('[data-notify="toggle"]');
      this.panel = this.$('[data-notify="panel"]');
      this.list = this.$("[data-list]");
      this.empty = this.$("[data-empty]");
      this.badge = this.$('[data-bind="count"]');

      this.button.addEventListener("click", () => this.setOpen(this.panel.hidden));
      document.addEventListener("click", (event) => {
        if (!this.root.contains(event.target)) this.setOpen(false);
      });
      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") this.setOpen(false);
      });
    }

    setOpen(open) {
      this.panel.hidden = !open;
      this.button.setAttribute("aria-expanded", String(open));
    }

    render({ alerts, sensors }) {
      const down = new Set(sensors.filter((s) => s.unreachable).map((s) => s.id));

      this.badge.hidden = down.size === 0;
      this.setText("count", String(down.size));
      this.setText("summary", `${down.size} active sensor alerts`);
      this.setText("total", String(alerts.length));
      this.empty.hidden = alerts.length > 0;

      this.renderList(this.list, alerts, {
        template: "tpl-alert-item",
        update: (item, alert) => {
          const stillDown = down.has(alert.sensorId);
          item.dataset.type = alert.type;
          View.fill(item, {
            name: alert.sensorName || alert.sensorId,
            detail: `${alert.type === "offline" ? "Went offline" : "Recovered"} at ${Format.timestamp(alert.timestamp)}`,
            state: stillDown ? "Still down" : "Recovered",
          });
          item.querySelector('[data-bind="state"]').dataset.state = stillDown ? "offline" : "online";
        },
      });
    }
  }

  S.views.NotificationView = NotificationView;
})(window.Seismic);
