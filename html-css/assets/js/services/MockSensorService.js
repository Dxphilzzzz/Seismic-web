/*
 * MockSensorService — simulates ESP32 heartbeats written to /sensors.
 *
 * One node ("Mati") periodically stops reporting so the admin UI can show
 * the full offline → toast → notification → recovered cycle:
 *   it starts 50s stale, goes unreachable ~10s after load, recovers at 70s,
 *   then repeats every `cycleMs`.
 *
 * Events:  "sensors"  raw sensor[]
 */
(function (S) {
  "use strict";

  const NODES = [
    { id: "node-banaybanay-01", name: "Banaybanay Node", batteryVoltage: 4.08, solarVoltage: 5.62, firmware: "v1.4.2" },
    { id: "node-lupon-01", name: "Lupon Node", batteryVoltage: 3.94, solarVoltage: 5.11, firmware: "v1.4.2" },
    { id: "node-mati-01", name: "Mati Node", batteryVoltage: 3.71, solarVoltage: 4.36, firmware: "v1.3.9" },
  ];

  const jitter = (value, amount) => Math.max(0, value + (Math.random() - 0.5) * amount);

  class MockSensorService extends S.core.EventEmitter {
    #timer = null;
    #sensors = [];
    #startedAt = 0;

    constructor({ heartbeatMs = 5000, flakyNodeId = "node-mati-01", outageMs = 70_000, cycleMs = 180_000 } = {}) {
      super();
      Object.assign(this, { heartbeatMs, flakyNodeId, outageMs, cycleMs });
    }

    start() {
      const now = Date.now();
      this.#startedAt = now;
      this.#sensors = NODES.map((node) => ({
        ...node,
        online: true,
        lastSeen: now - (node.id === this.flakyNodeId ? 50_000 : 2_000),
      }));
      this.#publish();
      this.#timer = setInterval(() => this.#heartbeat(), this.heartbeatMs);
    }

    stop() {
      clearInterval(this.#timer);
    }

    #heartbeat() {
      const now = Date.now();
      const inOutage = (now - this.#startedAt) % this.cycleMs < this.outageMs;

      this.#sensors = this.#sensors.map((sensor) => {
        if (sensor.id === this.flakyNodeId && inOutage) return sensor;
        return {
          ...sensor,
          lastSeen: now,
          batteryVoltage: jitter(sensor.batteryVoltage, 0.02),
          solarVoltage: jitter(sensor.solarVoltage, 0.1),
        };
      });
      this.#publish();
    }

    #publish() {
      this.emit("sensors", this.#sensors.map((s) => ({ ...s })));
    }
  }

  S.services.MockSensorService = MockSensorService;
})(window.Seismic);
