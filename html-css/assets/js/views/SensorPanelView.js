/*
 * SensorPanelView — one card per registered node (admin).
 */
(function (S) {
  "use strict";

  const { View } = S.core;
  const { Format } = S.utils;

  class SensorPanelView extends View {
    constructor(root) {
      super(root);
      this.list = this.$("[data-list]");
      this.empty = this.$("[data-empty]");
    }

    render({ sensors, now }) {
      this.empty.hidden = sensors.length > 0;
      this.list.hidden = sensors.length === 0;

      this.renderList(this.list, sensors, {
        template: "tpl-sensor-card",
        update: (card, sensor) => {
          card.dataset.state = sensor.unreachable ? "unreachable" : "online";
          View.fill(card, {
            name: sensor.name,
            id: sensor.id,
            state: sensor.unreachable ? "UNREACHABLE" : "ONLINE",
            seen: `Last seen: ${Format.relative(sensor.lastSeen, now)}`,
            battery: `${sensor.batteryVoltage.toFixed(2)}V`,
            solar: `${sensor.solarVoltage.toFixed(2)}V`,
            firmware: `Firmware ${sensor.firmware}`,
          });
        },
      });
    }
  }

  S.views.SensorPanelView = SensorPanelView;
})(window.Seismic);
