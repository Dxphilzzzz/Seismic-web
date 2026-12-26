/*
 * LineChart — one or more smooth line series with optional gradient area,
 * per-point dots and dashed reference lines (thresholds).
 *
 *   new LineChart(el, {
 *     series: [{ key: "magnitude", color: "var(--tone)", width: 2,
 *                area: 0.28,                 // gradient top opacity, or omit
 *                dot: (d) => d.status }],    // data-status per dot, or omit
 *     references: [{ y: 12, color: "var(--c-red)", opacity: 0.75 }],
 *   })
 */
(function (S) {
  "use strict";

  const { SvgChart, helpers } = S.charts;
  const { monotonePath, f } = helpers;

  class LineChart extends SvgChart {
    constructor(container, options = {}) {
      super(container, { series: [], references: [], includeReferences: true, ...options });
    }

    x(index) {
      const n = this.data.length;
      return n === 1 ? this.box.left + this.box.innerW / 2 : this.box.left + (index / (n - 1)) * this.box.innerW;
    }

    indexAt(pixelX) {
      const n = this.data.length;
      if (!n || pixelX < this.box.left - 8 || pixelX > this.box.right + 8) return -1;
      const index = Math.round(((pixelX - this.box.left) / this.box.innerW) * (n - 1));
      return Math.max(0, Math.min(n - 1, index));
    }

    yExtent() {
      const { series, references, includeReferences } = this.options;
      let min = Infinity;
      let max = -Infinity;
      for (const s of series) {
        for (const d of this.data) {
          min = Math.min(min, d[s.key]);
          max = Math.max(max, d[s.key]);
        }
      }
      if (includeReferences) {
        for (const r of references) {
          min = Math.min(min, r.y);
          max = Math.max(max, r.y);
        }
      }
      const pad = (max - min) * 0.05;
      return [min - pad, max + pad];
    }

    renderPlot() {
      const { series, references } = this.options;
      const { box, domain } = this;
      let defs = "";
      let layers = "";

      const refs = references
        .filter((r) => r.y >= domain.min && r.y <= domain.max)
        .map(
          (r) =>
            `<line x1="${box.left}" x2="${f(box.right)}" y1="${f(this.y(r.y))}" y2="${f(this.y(r.y))}" ` +
            `style="stroke:${r.color};stroke-opacity:${r.opacity ?? 0.7};stroke-dasharray:${r.dash ?? "6 3"}"/>`,
        )
        .join("");

      series.forEach((s, index) => {
        const points = this.data.map((d, i) => [this.x(i), this.y(d[s.key])]);
        const line = monotonePath(points);

        if (s.area) {
          const gradientId = `${this.id}-area-${index}`;
          defs +=
            `<linearGradient id="${gradientId}" x1="0" y1="0" x2="0" y2="1">` +
            `<stop offset="5%" style="stop-color:${s.color};stop-opacity:${s.area}"/>` +
            `<stop offset="95%" style="stop-color:${s.color};stop-opacity:0"/></linearGradient>`;
          layers += `<path fill="url(#${gradientId})" d="${line}L${f(points.at(-1)[0])},${f(box.bottom)}L${f(points[0][0])},${f(box.bottom)}Z"/>`;
        }

        layers += `<path class="chart__line" style="stroke:${s.color};stroke-width:${s.width ?? 2}" d="${line}"/>`;

        if (s.dot) {
          layers += points
            .map(([x, y], i) => `<circle class="chart__dot" cx="${f(x)}" cy="${f(y)}" r="2.5" data-status="${s.dot(this.data[i])}"/>`)
            .join("");
        }
      });

      return `<defs>${defs}</defs>${refs}${layers}`;
    }

    renderHover(index) {
      const x = f(this.x(index));
      const cursor = `<line class="chart__cursor" x1="${x}" x2="${x}" y1="${this.box.top}" y2="${f(this.box.bottom)}"/>`;
      const dots = this.options.series
        .map(
          (s) =>
            `<circle class="chart__active-dot" cx="${x}" cy="${f(this.y(this.data[index][s.key]))}" r="5" style="fill:${s.color}"/>`,
        )
        .join("");
      return cursor + dots;
    }
  }

  S.charts.LineChart = LineChart;
})(window.Seismic);
