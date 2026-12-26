/*
 * SensorModel — registered sensor nodes with computed reachability.
 * Online/offline is derived purely from `lastSeen` (re-evaluated every
 * second), exactly like the Next.js useSensors() hook.
 */
(function (S) {
  "use strict";

  const { Format } = S.utils;
  const { sensorTimeoutMs } = S.config;

  class SensorModel extends S.core.Model {
    #raw = [];

    constructor({ tickMs = 1000 } = {}) {
      super({ sensors: [], now: Date.now() });
      setInterval(() => this.#compute(), tickMs);
    }

    setSensors(rawSensors) {
      this.#raw = rawSensors;
      this.#compute();
    }

    get unreachableCount() {
      return this.state.sensors.filter((s) => s.unreachable).length;
    }

    isUnreachable(sensorId) {
      return this.state.sensors.some((s) => s.id === sensorId && s.unreachable);
    }

    #compute() {
      const now = Date.now();
      const sensors = this.#raw
        .map((s) => {
          const lastSeen = Format.normalizeTimestamp(s.lastSeen);
          const ageMs = Math.max(0, now - lastSeen);
          const computedOnline = ageMs <= sensorTimeoutMs;
          return { ...s, lastSeen, ageMs, computedOnline, unreachable: !computedOnline };
        })
        .sort((a, b) => a.name.localeCompare(b.name));
      this.setState({ sensors, now });
    }
  }

  S.models.SensorModel = SensorModel;
})(window.Seismic);
