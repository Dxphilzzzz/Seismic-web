/*
 * Format — date/number formatting helpers (no dependencies).
 */
(function (S) {
  "use strict";

  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const pad = (n) => String(n).padStart(2, "0");

  const Format = {
    /** Devices may send seconds or milliseconds; always return ms. */
    normalizeTimestamp(value) {
      const n = Number(value);
      if (!n || Number.isNaN(n)) return Date.now();
      return n < 10_000_000_000 ? n * 1000 : n;
    },

    /** "HH:mm:ss" */
    time(value) {
      const d = new Date(Format.normalizeTimestamp(value));
      return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    },

    /** "MMM dd, yyyy" */
    date(value) {
      const d = new Date(Format.normalizeTimestamp(value));
      return `${MONTHS[d.getMonth()]} ${pad(d.getDate())}, ${d.getFullYear()}`;
    },

    /** "MMM dd, yyyy HH:mm:ss" */
    timestamp(value) {
      return `${Format.date(value)} ${Format.time(value)}`;
    },

    /** "Wednesday, December 09, 2026" */
    longDate(date = new Date()) {
      return date.toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "2-digit",
        year: "numeric",
      });
    },

    /** "12s ago" / "5m ago" / "3h ago" / "2d ago" */
    relative(value, now = Date.now()) {
      const seconds = Math.floor(Math.max(0, now - Format.normalizeTimestamp(value)) / 1000);
      if (seconds < 60) return `${seconds}s ago`;
      const minutes = Math.floor(seconds / 60);
      if (minutes < 60) return `${minutes}m ago`;
      const hours = Math.floor(minutes / 60);
      if (hours < 24) return `${hours}h ago`;
      return `${Math.floor(hours / 24)}d ago`;
    },

    /** "yyyyMMdd-HHmmss" for export filenames. */
    fileStamp(date = new Date()) {
      return (
        `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-` +
        `${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`
      );
    },

    /** Fixed decimals, or "-" when there is no value. */
    fixed(value, digits) {
      return Number.isFinite(value) ? value.toFixed(digits) : "-";
    },
  };

  S.utils.Format = Format;
})(window.Seismic);
