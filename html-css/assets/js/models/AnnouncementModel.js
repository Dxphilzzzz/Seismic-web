/*
 * AnnouncementModel — public announcements + admin activity log.
 *
 * Stand-in for Firebase /announcements and /activityLogs, persisted in
 * localStorage. Listening to the window "storage" event means an
 * announcement published in an admin tab appears live in public tabs.
 */
(function (S) {
  "use strict";

  const { LocalStore } = S.utils;
  const { storageKeys, maxAnnouncements, maxActivities } = S.config;

  let sequence = 0;
  const uid = (prefix) => `${prefix}-${Date.now().toString(36)}-${(sequence++).toString(36)}`;

  const SEED = [
    {
      id: "a-seed",
      title: "Scheduled sensor maintenance",
      message: "The Mati node may report intermittently while its solar panel is serviced this week.",
      tone: "maintenance",
      active: true,
      createdAt: Date.now() - 3_600_000,
      createdBy: S.config.testAdmin.email,
    },
  ];

  class AnnouncementModel extends S.core.Model {
    constructor() {
      super({ announcements: [], activities: [] });
      if (!LocalStore.has(storageKeys.announcements)) LocalStore.write(storageKeys.announcements, SEED);
      this.#load();

      window.addEventListener("storage", (event) => {
        if (event.key === storageKeys.announcements || event.key === storageKeys.activities) this.#load();
      });
    }

    get activeAnnouncement() {
      return this.state.announcements.find((a) => a.active) ?? null;
    }

    async create({ title, message, tone, actor }) {
      const announcement = { id: uid("a"), title, message, tone, active: true, createdAt: Date.now(), createdBy: actor };
      this.#save(
        [announcement, ...this.state.announcements],
        this.#log("announcement_created", `Published announcement “${title}”`, actor),
      );
    }

    async update(id, { title, message, tone, actor }) {
      this.#save(
        this.state.announcements.map((a) => (a.id === id ? { ...a, title, message, tone } : a)),
        this.#log("announcement_updated", `Updated announcement “${title}”`, actor),
      );
    }

    async remove(id, { actor }) {
      const target = this.state.announcements.find((a) => a.id === id);
      if (!target) return;
      this.#save(
        this.state.announcements.filter((a) => a.id !== id),
        this.#log("announcement_removed", `Removed announcement “${target.title}”`, actor),
      );
    }

    #log(type, message, actor) {
      return { id: uid("log"), type, message, timestamp: Date.now(), actor: actor || "Administrator" };
    }

    #save(announcements, logEntry) {
      const next = {
        announcements: announcements.slice(0, maxAnnouncements),
        activities: [logEntry, ...this.state.activities].slice(0, maxActivities),
      };
      const ok =
        LocalStore.write(storageKeys.announcements, next.announcements) &&
        LocalStore.write(storageKeys.activities, next.activities);
      if (!ok) throw new Error("Unable to persist announcement.");
      this.setState(next);
    }

    #load() {
      const byNewest = (key) => (a, b) => b[key] - a[key];
      this.setState({
        announcements: LocalStore.read(storageKeys.announcements, []).sort(byNewest("createdAt")),
        activities: LocalStore.read(storageKeys.activities, []).sort(byNewest("timestamp")),
      });
    }
  }

  S.models.AnnouncementModel = AnnouncementModel;
})(window.Seismic);
