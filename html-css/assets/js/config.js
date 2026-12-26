/*
 * App configuration — every tunable constant lives here.
 */
(function (S) {
  "use strict";

  S.config = Object.freeze({
    /** Magnitude (m/s²) at or above which a reading is MODERATE / STRONG. */
    thresholds: Object.freeze({ moderate: 10.5, strong: 12 }),

    /** A sensor is unreachable when its last heartbeat is older than this. */
    sensorTimeoutMs: 60_000,

    maxHistory: 500,
    maxChartPoints: 100,
    maxAlerts: 50,
    maxAnnouncements: 20,
    maxActivities: 50,
    pageSize: 10,

    /** Test-only admin account (same as the Next.js app). Not real security. */
    testAdmin: Object.freeze({ email: "admin@seismic.local", password: "admin123" }),

    storageKeys: Object.freeze({
      session: "seismic-test-admin",
      prefs: "seismic-prefs", // also read by boot/theme.js
      announcements: "seismic-announcements",
      activities: "seismic-activities",
      alerts: "seismic-alerts",
    }),

    routes: Object.freeze({
      public: "index.html",
      admin: "admin.html",
      login: "login.html",
    }),
  });
})(window.Seismic);
