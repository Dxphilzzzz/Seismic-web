/*
 * AuthModel — TEST-ONLY admin session kept in localStorage, mirroring the
 * Next.js app's useAuth(). It provides no real security; swap for Firebase
 * Auth (signInWithEmailAndPassword) before going to production.
 */
(function (S) {
  "use strict";

  const { LocalStore } = S.utils;
  const { storageKeys, testAdmin } = S.config;

  const toUser = (email) => (email ? { uid: "test-admin", email, displayName: "Test Admin" } : null);

  class AuthModel extends S.core.Model {
    constructor() {
      super({ user: toUser(LocalStore.read(storageKeys.session)) });
    }

    get user() {
      return this.state.user;
    }

    signIn(email, password) {
      const normalized = String(email).trim().toLowerCase();
      if (normalized !== testAdmin.email || password !== testAdmin.password) {
        throw new Error("Invalid test admin credentials.");
      }
      LocalStore.write(storageKeys.session, normalized);
      this.setState({ user: toUser(normalized) });
      return this.user;
    }

    signOut() {
      LocalStore.remove(storageKeys.session);
      this.setState({ user: null });
    }
  }

  S.models.AuthModel = AuthModel;
})(window.Seismic);
