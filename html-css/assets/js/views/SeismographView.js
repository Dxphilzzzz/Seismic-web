/*
 * SeismographView — live magnitude waveform, current readout and a
 * selectable time window. The section's data-status drives the colour of
 * the line, gradient and readout through CSS.
 */
(function (S) {
  "use strict";

  const { Intensity } = S.utils;
  const { thresholds } = S.config;

  class SeismographView extends S.core.View {
    #data = [];
    #current = 0;

    constructor(root) {
      super(root);
      const select = this.$('[data-input="window"]');
      this.windowMinutes = Number(select.value);
      select.addEventListener("change", () => {
        this.windowMinutes = Number(select.value);
        this.#draw();
      });

      this.chart = new S.charts.LineChart(this.$("[data-chart]"), {
        series: [{ key: "magnitude", color: "var(--tone)", width: 2, area: 0.28, dot: (d) => d.status }],
        references: [
          { y: thresholds.moderate, color: "var(--c-yellow)", opacity: 0.7 },
          { y: thresholds.strong, color: "var(--c-red)", opacity: 0.75 },
        ],
        tooltip: (d) =>
          `<p class="tooltip__label">${d.label}</p>` +
          `<p class="tooltip__value" data-status="${d.status}">${d.magnitude.toFixed(4)}</p>` +
          `<p class="tooltip__meta">m/s² · ${d.status}</p>`,
      });
    }

    render(chartData, currentMagnitude) {
      this.#data = chartData;
      this.#current = currentMagnitude;
      this.#draw();
    }

    #draw() {
      const status = Intensity.classify(this.#current);
      this.root.dataset.status = status;
      this.setText("current", this.#current.toFixed(4));
      this.setText("status", status);

      const cutoff = Date.now() - this.windowMinutes * 60_000;
      const visible = this.#data.filter((point) => point.timestamp >= cutoff);
      this.chart.setData(visible, this.#data.length ? "No readings in this time window" : "Waiting for data...");
    }
  }

  S.views.SeismographView = SeismographView;
})(window.Seismic);
