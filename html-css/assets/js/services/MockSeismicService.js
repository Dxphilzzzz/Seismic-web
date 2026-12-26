/*
 * MockSeismicService — simulates the Firebase /readings feed and
 * .info/connected so the static UI is fully alive without a backend.
 *
 * Events (the contract a real FirebaseSeismicService would also implement):
 *   "connection"  boolean
 *   "history"     raw reading[]  (initial snapshot)
 *   "reading"     raw reading    (each new reading)
 *   "error"       string
 */
(function (S) {
  "use strict";

  const GRAVITY = 9.81;
  const YEAR_MS = 365 * 24 * 60 * 60 * 1000;
  let sequence = 0;

  /** Standard normal random number (Box–Muller). */
  const gaussian = () => {
    let u = 0;
    let v = 0;
    while (!u) u = Math.random();
    while (!v) v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };

  class MockSeismicService extends S.core.EventEmitter {
    #timer = null;

    constructor({ intervalMs = 2000, connectDelayMs = 700, eventProbability = 0.05 } = {}) {
      super();
      this.intervalMs = intervalMs;
      this.connectDelayMs = connectDelayMs;
      this.eventProbability = eventProbability;
    }

    start() {
      setTimeout(() => {
        this.emit("connection", true);
        this.emit("history", this.#seedHistory());
        this.#timer = setInterval(() => this.emit("reading", this.#reading()), this.intervalMs);
      }, this.connectDelayMs);
    }

    stop() {
      clearInterval(this.#timer);
      this.emit("connection", false);
    }

    /** One MPU6050-like sample: gravity on Z plus noise, occasionally a quake. */
    #reading(timestamp = Date.now()) {
      const quake = Math.random() < this.eventProbability;
      const spread = quake ? 2.2 : 0.18;
      const x = gaussian() * spread;
      const y = gaussian() * spread;
      const z = GRAVITY * (quake ? 1.08 + Math.random() * 0.35 : 1) + gaussian() * 0.12;
      return {
        id: `r${timestamp.toString(36)}${(sequence++).toString(36)}`,
        x,
        y,
        z,
        magnitude: Math.hypot(x, y, z),
        timestamp,
      };
    }

    /** 400 readings spread over the past year + 100 from the last 5 minutes. */
    #seedHistory() {
      const now = Date.now();
      const rows = [];
      for (let i = 0; i < 400; i++) rows.push(this.#reading(Math.round(now - Math.random() * YEAR_MS)));
      for (let i = 0; i < 100; i++) rows.push(this.#reading(now - 1000 - i * 3000));
      return rows;
    }
  }

  S.services.MockSeismicService = MockSeismicService;
})(window.Seismic);
