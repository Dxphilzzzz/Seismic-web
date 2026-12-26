/*
 * AxesChartView — X / Y / Z accelerometer axes from the MPU6050.
 */
(function (S) {
  "use strict";

  const AXES = [
    { key: "x", color: "var(--c-blue)", tone: "tone-blue" },
    { key: "y", color: "var(--c-lime)", tone: "tone-lime" },
    { key: "z", color: "var(--c-yellow)", tone: "tone-yellow" },
  ];

  class AxesChartView extends S.core.View {
    constructor(root) {
      super(root);
      this.chart = new S.charts.LineChart(this.$("[data-chart]"), {
        series: AXES.map(({ key, color }) => ({ key, color, width: 1.7 })),
        emptyText: "Waiting for data...",
        tooltip: (d) =>
          `<p class="tooltip__label">${d.label}</p>` +
          AXES.map(
            ({ key, tone }) => `<p class="tooltip__row ${tone}"><span>${key.toUpperCase()}</span><span>${d[key].toFixed(4)}</span></p>`,
          ).join(""),
      });
    }

    render(chartData) {
      this.chart.setData(chartData);
    }
  }

  S.views.AxesChartView = AxesChartView;
})(window.Seismic);
