/*
 * TrendChartView — "Activity overview" bar chart with Day/Week/Monthly toggle.
 */
(function (S) {
  "use strict";

  class TrendChartView extends S.core.View {
    constructor(root, { onPeriodChange }) {
      super(root);
      this.chart = new S.charts.BarChart(this.$("[data-chart]"), {
        tooltip: (d) => `<p class="tooltip__label">${d.label}</p><p>count : <strong>${d.count}</strong></p>`,
      });
      this.on("click", "[data-period]", (event, button) => {
        this.setPeriod(button.dataset.period);
        onPeriodChange(button.dataset.period);
      });
    }

    get period() {
      return this.$('[data-period][aria-pressed="true"]')?.dataset.period ?? "monthly";
    }

    setPeriod(period) {
      this.$$("[data-period]").forEach((button) => {
        button.setAttribute("aria-pressed", String(button.dataset.period === period));
      });
    }

    render(trendData) {
      this.chart.setData(trendData);
    }
  }

  S.views.TrendChartView = TrendChartView;
})(window.Seismic);
