/*
 * Model — base class for application state.
 * State is treated as immutable: setState() replaces it and emits "change",
 * which controllers listen to in order to re-render views.
 */
(function (S) {
  "use strict";

  class Model extends S.core.EventEmitter {
    constructor(initialState = {}) {
      super();
      this.state = { ...initialState };
    }

    setState(patch) {
      this.state = { ...this.state, ...patch };
      this.emit("change", this.state);
    }
  }

  S.core.Model = Model;
})(window.Seismic);
