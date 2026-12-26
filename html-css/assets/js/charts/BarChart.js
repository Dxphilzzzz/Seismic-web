/*
 * BarChart — single-series vertical bars with rounded tops (activity trend).
 */
(function (S) {
  "use strict";

  const { SvgChart, helpers } = S.charts;
  const { f } = helpers;

  /** Bar path with rounded top corners only. */
  const roundedTop = (x, y, w, h, r) => {
    const radius = Math.min(r, w / 2, h);
    return (
      `M${f(x)},${f(y + h)}V${f(y + radius)}Q${f(x)},${f(y)} ${f(x + radius)},${f(y)}` +
      `H${f(x + w - radius)}Q${f(x + w)},${f(y)} ${f(x + w)},${f(y + radius)}V${f(y + h)}Z`
    );
  };

  class BarChart extends SvgChart {
    constructor(container, options = {}) {
      super(container, {
        valueKey: "count",
        integerTicks: true,
        maxXTicks: 12,
        margin: { top: 8, right: 8, bottom: 24, left: 36 },
        yFormat: (v) => String(Math.round(v)),
        ...options,
      });
    }

    get band() {
      return this.box.innerW / this.data.length;
    }

    x(index) {
      return this.box.left + this.band * (index + 0.5);
    }

    indexAt(pixelX) {
      const index = Math.floor((pixelX - this.box.left) / this.band);
      return index >= 0 && index < this.data.length ? index : -1;
    }

    yExtent() {
      const key = this.options.valueKey;
      return [0, Math.max(1, ...this.data.map((d) => d[key]))];
    }

    renderPlot() {
      const key = this.options.valueKey;
      const width = Math.min(40, this.band * 0.7);
      const bars = this.data
        .map((d, i) => {
          if (!d[key]) return "";
          const top = this.y(d[key]);
          return `<path class="chart__bar" d="${roundedTop(this.x(i) - width / 2, top, width, this.box.bottom - top, 6)}"/>`;
        })
        .join("");
      return `<g>${bars}</g>`;
    }

    renderHover(index) {
      const { box } = this;
      return `<rect class="chart__band" x="${f(box.left + this.band * index)}" y="${box.top}" width="${f(this.band)}" height="${f(box.innerH)}"/>`;
    }
  }

  S.charts.BarChart = BarChart;
})(window.Seismic);
