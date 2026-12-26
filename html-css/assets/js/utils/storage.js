/*
 * LocalStore — JSON wrapper around localStorage that never throws
 * (private mode, quota exceeded or corrupt data fall back gracefully).
 */
(function (S) {
  "use strict";

  const LocalStore = {
    read(key, fallback = null) {
      try {
        const raw = localStorage.getItem(key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch {
        return fallback;
      }
    },

    write(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
      } catch {
        return false;
      }
    },

    remove(key) {
      try {
        localStorage.removeItem(key);
      } catch {
        /* ignore */
      }
    },

    has(key) {
      try {
        return localStorage.getItem(key) !== null;
      } catch {
        return false;
      }
    },
  };

  S.utils.LocalStore = LocalStore;
})(window.Seismic);
