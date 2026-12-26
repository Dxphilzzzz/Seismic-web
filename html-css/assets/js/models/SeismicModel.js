/*
 * SeismicModel — readings history, live reading and connection state,
 * plus every value derived from them (chart series, analytics, trend
 * buckets, event-log queries). Views never compute domain data themselves.
 */
(function (S) {
  "use strict";

  const { Format, Intensity } = S.utils;
  const { maxHistory, maxChartPoints } = S.config;

  class SeismicModel extends S.core.Model {
    constructor() {
      super({
        history: [], // newest first
        live: null,
        isConnected: false,
        isLoading: true,
        error: null,
        lastUpdate: null,
      });
    }

    // ---- Mutations -----------------------------------------------------------

    setHistory(rawReadings) {
      const history = rawReadings
        .map(SeismicModel.normalize)
        .sort((a, b) => b.timestamp - a.timestamp)
        .slice(0, maxHistory);
      this.#commit(history);
    }

    addReading(raw) {
      this.#commit([SeismicModel.normalize(raw), ...this.state.history].slice(0, maxHistory));
    }

    setConnected(isConnected) {
      this.setState({ isConnected });
    }

    setError(error) {
      this.setState({ error, isLoading: false });
    }

    #commit(history) {
      const live = history[0] ?? null;
      this.setState({
        history,
        live,
        isLoading: false,
        lastUpdate: live ? new Date(live.timestamp) : null,
      });
    }

    // ---- Derived data --------------------------------------------------------

    /** Last N readings, oldest first, with an "HH:mm:ss" label. */
    get chartData() {
      return this.state.history
        .slice(0, maxChartPoints)
        .reverse()
        .map((r) => ({ ...r, label: Format.time(r.timestamp) }));
    }

    get peak() {
      return this.state.history.reduce((max, r) => Math.max(max, r.magnitude), 0);
    }

    /** Summary statistics, or null when there is no data. */
    analytics(now = Date.now()) {
      const rows = this.state.history;
      if (!rows.length) return null;

      const counts = { WEAK: 0, MODERATE: 0, STRONG: 0 };
      let sum = 0;
      let peak = -Infinity;
      let lowest = Infinity;
      let daily = 0;
      let hourly = 0;

      for (const r of rows) {
        sum += r.magnitude;
        peak = Math.max(peak, r.magnitude);
        lowest = Math.min(lowest, r.magnitude);
        counts[r.status] += 1;
        if (r.timestamp > now - 86_400_000) daily += 1;
        if (r.timestamp > now - 3_600_000) hourly += 1;
      }

      const mostFrequent = Object.entries(counts).sort(([, a], [, b]) => b - a)[0][0];
      return { average: sum / rows.length, peak, lowest, daily, hourly, mostFrequent };
    }

    /** Event counts bucketed by hour (day), day (week) or month (monthly). */
    trend(period, now = new Date()) {
      const buckets = [];
      if (period === "day") {
        const start = new Date(now);
        start.setMinutes(0, 0, 0);
        start.setHours(start.getHours() - 23);
        for (let h = 0; h < 24; h++) buckets.push(new Date(start.getFullYear(), start.getMonth(), start.getDate(), start.getHours() + h));
      } else if (period === "week") {
        const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
        for (let d = 0; d < 7; d++) buckets.push(new Date(start.getFullYear(), start.getMonth(), start.getDate() + d));
      } else {
        for (let m = 11; m >= 0; m--) buckets.push(new Date(now.getFullYear(), now.getMonth() - m, 1));
      }

      const bucketKey = (timestamp) => {
        const d = new Date(timestamp);
        if (period === "day") return new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()).getTime();
        if (period === "week") return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
        return new Date(d.getFullYear(), d.getMonth(), 1).getTime();
      };

      const totals = new Map(buckets.map((b) => [b.getTime(), 0]));
      for (const r of this.state.history) {
        const key = bucketKey(r.timestamp);
        if (totals.has(key)) totals.set(key, totals.get(key) + 1);
      }

      const label = {
        day: (d) => d.toLocaleTimeString([], { hour: "numeric" }),
        week: (d) => d.toLocaleDateString([], { weekday: "short" }),
        monthly: (d) => d.toLocaleDateString([], { month: "short" }),
      }[period];

      return buckets.map((b) => ({ label: label(b), count: totals.get(b.getTime()) }));
    }

    // ---- Static helpers ------------------------------------------------------

    /** Coerce a raw device reading into the canonical shape. */
    static normalize(raw) {
      const magnitude = Number(raw.magnitude) || 0;
      const timestamp = Format.normalizeTimestamp(raw.timestamp);
      return {
        id: String(raw.id ?? timestamp),
        magnitude,
        status: Intensity.LEVELS.includes(raw.status) ? raw.status : Intensity.classify(magnitude),
        x: Number(raw.x) || 0,
        y: Number(raw.y) || 0,
        z: Number(raw.z) || 0,
        timestamp,
      };
    }

    /** Filter + sort for the event log. */
    static query(rows, { search = "", status = "ALL", sortKey = "timestamp", sortDir = "desc" } = {}) {
      const text = search.trim().toLowerCase();
      const direction = sortDir === "asc" ? 1 : -1;

      return rows
        .filter((r) => status === "ALL" || r.status === status)
        .filter(
          (r) =>
            !text ||
            r.status.toLowerCase().includes(text) ||
            r.magnitude.toFixed(4).includes(text) ||
            Format.timestamp(r.timestamp).toLowerCase().includes(text),
        )
        .sort((a, b) => (a[sortKey] < b[sortKey] ? -1 : a[sortKey] > b[sortKey] ? 1 : 0) * direction);
    }
  }

  S.models.SeismicModel = SeismicModel;
})(window.Seismic);
