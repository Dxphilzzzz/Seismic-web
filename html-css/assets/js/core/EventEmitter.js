/*
 * EventEmitter — minimal publish/subscribe base used by models and services.
 */
(function (S) {
  "use strict";

  class EventEmitter {
    #handlers = new Map();

    /** Subscribe; returns an unsubscribe function. */
    on(event, handler) {
      if (!this.#handlers.has(event)) this.#handlers.set(event, new Set());
      this.#handlers.get(event).add(handler);
      return () => this.off(event, handler);
    }

    off(event, handler) {
      this.#handlers.get(event)?.delete(handler);
    }

    emit(event, payload) {
      this.#handlers.get(event)?.forEach((handler) => handler(payload));
    }
  }

  S.core.EventEmitter = EventEmitter;
})(window.Seismic);
