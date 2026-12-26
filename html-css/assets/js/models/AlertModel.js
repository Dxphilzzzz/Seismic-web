/*
 * AlertModel — watches SensorModel for online ⇄ offline transitions and
 * records alert events (persisted) plus transient toasts.
 * The first snapshot only records a baseline, so no alerts fire on load.
 */
(function (S) {
  "use strict";

  const { LocalStore } = S.utils;
  const { storageKeys, maxAlerts } = S.config;

  let sequence = 0;
  const uid = () => `${Date.now().toString(36)}-${(sequence++).toString(36)}`;

  class AlertModel extends S.core.Model {
    #previous = null; // Map<sensorId, computedOnline>

    constructor(sensorModel) {
      super({ alerts: LocalStore.read(storageKeys.alerts, []), toasts: [] });
      sensorModel.on("change", ({ sensors }) => this.#detect(sensors));
    }

    dismissToast(id) {
      this.setState({ toasts: this.state.toasts.filter((t) => t.id !== id) });
    }

    #detect(sensors) {
      if (!sensors.length) return;

      if (!this.#previous) {
        this.#previous = new Map(sensors.map((s) => [s.id, s.computedOnline]));
        return;
      }

      const alerts = [];
      const toasts = [];

      for (const sensor of sensors) {
        const wasOnline = this.#previous.get(sensor.id);
        this.#previous.set(sensor.id, sensor.computedOnline);
        if (wasOnline === undefined || wasOnline === sensor.computedOnline) continue;

        const type = sensor.computedOnline ? "recovered" : "offline";
        const base = { id: uid(), sensorId: sensor.id, type, timestamp: Date.now() };
        alerts.push({ ...base, sensorName: sensor.name });
        toasts.push({
          ...base,
          message: type === "offline" ? `Sensor ${sensor.name} unreachable` : `Sensor ${sensor.name} recovered`,
        });
      }

      if (!alerts.length) return;

      const allAlerts = [...alerts, ...this.state.alerts].slice(0, maxAlerts);
      LocalStore.write(storageKeys.alerts, allAlerts);
      this.setState({ alerts: allAlerts, toasts: [...toasts, ...this.state.toasts] });
    }
  }

  S.models.AlertModel = AlertModel;
})(window.Seismic);
