/*
 * AnalyticsView — six computed statistic tiles.
 */
(function (S) {
  "use strict";

  const { Format } = S.utils;

  class AnalyticsView extends S.core.View {
    render(analytics, totalEvents) {
      this.setText("total", String(totalEvents));

      const a = analytics ?? {};
      this.setText("average", Format.fixed(a.average, 4));
      this.setText("peak", Format.fixed(a.peak, 4));
      this.setText("lowest", Format.fixed(a.lowest, 4));
      this.setText("daily", analytics ? String(a.daily) : "-");
      this.setText("hourly", analytics ? String(a.hourly) : "-");
      this.setText("mostFrequent", a.mostFrequent ?? "-");

      const badge = this.$('[data-bind="mostFrequent"]');
      if (a.mostFrequent) badge.dataset.status = a.mostFrequent;
      else delete badge.dataset.status;
    }
  }

  S.views.AnalyticsView = AnalyticsView;
})(window.Seismic);
