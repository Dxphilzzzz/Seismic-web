/*
 * MagnitudeHistoryView — last 100 magnitudes with threshold lines and a
 * peak badge. The line colour follows the peak's intensity.
 */
(function (S) {
  "use strict";

  const { Intensity } = S.utils;
  const { thresholds } = S.config;

  class MagnitudeHistoryView extends S.core.View {
    constructor(root) {
      super(root);
      this.peakBadge = this.$('[data-bind="peak"]');
      this.chart = new S.charts.LineChart(this.$("[data-chart]"), {
        series: [{ key: "magnitude", color: "var(--tone)", width: 2, area: 0.24 }],
        references: [
          { y: thresholds.moderate, color: "var(--c-yellow)", opacity: 0.6, dash: "4 3" },
          { y: thresholds.strong, color: "var(--c-red)", opacity: 0.7, dash: "4 3" },
        ],
        emptyText: "No history available yet...",
        tooltip: (d) => `<p class="tooltip__label">${d.label}</p><p>magnitude : <strong>${d.magnitude.toFixed(4)}</strong></p>`,
      });
    }

    render(chartData) {
      const peak = chartData.reduce((max, d) => Math.max(max, d.magnitude), 0);
      this.peakBadge.hidden = peak <= 0;
      this.peakBadge.textContent = `Peak: ${peak.toFixed(3)}`;
      this.$("[data-chart]").dataset.status = Intensity.classify(peak);
      this.chart.setData(chartData);
    }
  }

  S.views.MagnitudeHistoryView = MagnitudeHistoryView;
})(window.Seismic);
