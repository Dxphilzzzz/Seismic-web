/*
 * DashboardController — composition root for the public and admin dashboards.
 *
 *   services ──events──▶ models ──"change"──▶ controller ──render()──▶ views
 *   views ──callbacks (user intent)──▶ controller ──▶ models
 *
 * Views never talk to models or to each other; models never touch the DOM.
 */
(function (S) {
  "use strict";

  const { models: M, views: V, services: Svc, utils, config } = S;

  class DashboardController {
    #frame = 0;
    #trendPeriod = "monthly";

    constructor({ role = "public" } = {}) {
      this.role = role;
      this.isAdmin = role === "admin";
    }

    init() {
      S.core.Icons.hydrate(document);

      // ---- Models & services ---------------------------------------------------
      this.prefs = new M.PreferencesModel();
      this.seismic = new M.SeismicModel();
      this.announcements = new M.AnnouncementModel();
      this.dataService = new Svc.MockSeismicService();

      // ---- Views ---------------------------------------------------------------
      this.views = {
        loader: new V.LoaderView("#loader"),
        error: new V.ErrorBannerView("#error-banner"),
        header: new V.HeaderView("#app-header", {
          "toggle-theme": () => this.prefs.toggleTheme(),
          download: () => utils.Exporter.csv(this.seismic.state.history, { isoTime: true }),
          logout: () => this.#logout(),
        }),
        kpis: new V.KpiView("#kpis"),
        trend: new V.TrendChartView("#activity-trend", {
          onPeriodChange: (period) => {
            this.#trendPeriod = period;
            this.views.trend.render(this.seismic.trend(period));
          },
        }),
        overview: new V.OverviewView("#overview"),
        seismograph: new V.SeismographView("#seismograph"),
        axes: new V.AxesChartView("#axes-chart"),
        magnitudeHistory: new V.MagnitudeHistoryView("#magnitude-history"),
        analytics: new V.AnalyticsView("#analytics"),
        events: new V.EventTableView("#event-log", {
          onExport: (format, rows) => (format === "excel" ? utils.Exporter.excel(rows) : utils.Exporter.csv(rows)),
        }),
      };
      this.#trendPeriod = this.views.trend.period;

      if (this.isAdmin) this.#initAdmin();
      else this.views.banner = new V.AnnouncementBannerView("#announcement-banner");

      // ---- Bindings ------------------------------------------------------------
      this.dataService.on("connection", (connected) => this.seismic.setConnected(connected));
      this.dataService.on("history", (rows) => this.seismic.setHistory(rows));
      this.dataService.on("reading", (row) => this.seismic.addReading(row));
      this.dataService.on("error", (message) => this.seismic.setError(message));

      this.seismic.on("change", () => this.#scheduleRender());
      this.prefs.on("change", (state) => this.#applyPreferences(state));
      this.announcements.on("change", (state) => this.#renderAnnouncements(state));

      // ---- Initial paint & start ----------------------------------------------
      this.#applyPreferences(this.prefs.state);
      this.#renderAnnouncements(this.announcements.state);
      this.#renderSeismic();
      this.#tickClock();
      setInterval(() => this.#tickClock(), 1000);
      this.dataService.start();
    }

    #initAdmin() {
      this.auth = new M.AuthModel();
      this.actor = this.auth.user?.email ?? "Administrator";

      this.sensorService = new Svc.MockSensorService();
      this.sensors = new M.SensorModel();
      this.alerts = new M.AlertModel(this.sensors);

      Object.assign(this.views, {
        sidebar: new V.SidebarView("#sidebar", {
          onToggleCollapse: () => this.prefs.toggleSidebar(),
          onToggleTheme: () => this.prefs.toggleTheme(),
          onOpen: (view) => this.views.modal.open(view),
        }),
        sensorPanel: new V.SensorPanelView("#sensor-panel"),
        notifications: new V.NotificationView("#notifications"),
        toasts: new V.ToastView("#toasts", { onDismiss: (id) => this.alerts.dismissToast(id) }),
        modal: new V.AdminModalView("#admin-modal", {
          onSubmit: ({ id, ...input }) =>
            id
              ? this.announcements.update(id, { ...input, actor: this.actor })
              : this.announcements.create({ ...input, actor: this.actor }),
          onRemove: (announcement) => this.announcements.remove(announcement.id, { actor: this.actor }),
        }),
      });
      this.views.header.setUser(this.actor);

      const renderNotifications = () =>
        this.views.notifications.render({ alerts: this.alerts.state.alerts, sensors: this.sensors.state.sensors });

      this.sensorService.on("sensors", (raw) => this.sensors.setSensors(raw));
      this.sensors.on("change", (state) => {
        this.views.sensorPanel.render(state);
        renderNotifications();
      });
      this.alerts.on("change", (state) => {
        this.views.toasts.render(state.toasts);
        renderNotifications();
      });

      this.views.sensorPanel.render(this.sensors.state);
      renderNotifications();
      this.sensorService.start();
    }

    // ---- Rendering -------------------------------------------------------------

    /** Coalesce bursts of model changes into one paint per animation frame. */
    #scheduleRender() {
      if (this.#frame) return;
      this.#frame = requestAnimationFrame(() => {
        this.#frame = 0;
        this.#renderSeismic();
      });
    }

    #renderSeismic() {
      const { views, seismic } = this;
      const state = seismic.state;
      const chartData = seismic.chartData;

      views.loader.setLoading(state.isLoading);
      views.error.render(state.error);
      views.header.render(state);
      views.kpis.render(state, seismic.peak);
      views.overview.render(state);
      views.trend.render(seismic.trend(this.#trendPeriod));
      views.seismograph.render(chartData, state.live?.magnitude ?? 0);
      views.axes.render(chartData);
      views.magnitudeHistory.render(chartData);
      views.analytics.render(seismic.analytics(), state.history.length);
      views.events.render(state.history);
    }

    #renderAnnouncements(state) {
      this.views.banner?.render(this.announcements.activeAnnouncement);
      this.views.modal?.render(state);
    }

    #applyPreferences({ theme, sidebarCollapsed }) {
      document.documentElement.dataset.theme = theme;
      this.views.sidebar?.setCollapsed(sidebarCollapsed);
    }

    #tickClock() {
      this.views.header.setClock(new Date());
    }

    #logout() {
      this.auth?.signOut();
      window.location.replace(config.routes.login);
    }
  }

  S.controllers.DashboardController = DashboardController;
})(window.Seismic);
