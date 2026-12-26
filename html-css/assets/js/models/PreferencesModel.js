/*
 * PreferencesModel — UI preferences persisted across reloads
 * (theme, sidebar collapsed).
 */
(function (S) {
  "use strict";

  const { LocalStore } = S.utils;
  const KEY = S.config.storageKeys.prefs;
  const DEFAULTS = { theme: "light", sidebarCollapsed: false };

  class PreferencesModel extends S.core.Model {
    constructor() {
      super({ ...DEFAULTS, ...LocalStore.read(KEY, {}) });
    }

    toggleTheme() {
      this.#update({ theme: this.state.theme === "dark" ? "light" : "dark" });
    }

    toggleSidebar() {
      this.#update({ sidebarCollapsed: !this.state.sidebarCollapsed });
    }

    #update(patch) {
      this.setState(patch);
      LocalStore.write(KEY, this.state);
    }
  }

  S.models.PreferencesModel = PreferencesModel;
})(window.Seismic);
