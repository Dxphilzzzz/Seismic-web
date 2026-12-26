/*
 * SvgChart — abstract base for the dependency-free SVG charts.
 *
 * Handles everything chart types share: sizing (ResizeObserver), nice Y
 * ticks, grid, axis labels, empty state, hover cursor and tooltip.
 * Subclasses implement the template methods:
 *
 *   x(index)          → pixel x of a datum
 *   indexAt(pixelX)   → datum index under the pointer (or -1)
 *   yExtent()         → [min, max] of the values to plot
 *   renderPlot()      → SVG markup for the series
 *   renderHover(i)    → SVG markup for the hover indicator
 *
 * All colours are CSS (classes / var()), so theme changes need no redraw.
 */
(function (S) {
  "use strict";

  let instances = 0;
  const f = (n) => n.toFixed(1);
  const escapeText = (value) =>
    String(value).replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[c]);

  /** Expand [min, max] to round tick values (1 / 2 / 5 × 10ⁿ steps). */
  function niceScale(min, max, count = 5, integer = false) {
    if (!Number.isFinite(min) || !Number.isFinite(max)) [min, max] = [0, 1];
    if (min === max) {
      const pad = Math.abs(min) * 0.1 || 1;
      min -= pad;
      max += pad;
    }
    const rough = (max - min) / Math.max(1, count - 1);
    const magnitude = 10 ** Math.floor(Math.log10(rough));
    const norm = rough / magnitude;
    let step = (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * magnitude;
    if (integer) step = Math.max(1, Math.round(step));

    const lo = Math.floor(min / step) * step;
    const hi = Math.ceil(max / step) * step;
    const ticks = [];
    for (let v = lo; v <= hi + step * 1e-6; v += step) ticks.push(Number(v.toFixed(10)));
    return { min: lo, max: hi, ticks };
  }

  /** Smooth path through points without overshoot (monotone-X cubic, like Recharts "monotone"). */
  function monotonePath(points) {
    const n = points.length;
    if (!n) return "";
    if (n === 1) return `M${f(points[0][0])},${f(points[0][1])}`;

    const slopes = [];
    for (let i = 0; i < n - 1; i++) {
      const dx = points[i + 1][0] - points[i][0];
      slopes.push(dx ? (points[i + 1][1] - points[i][1]) / dx : 0);
    }

    const tangents = [slopes[0]];
    for (let i = 1; i < n - 1; i++) {
      tangents.push(slopes[i - 1] * slopes[i] <= 0 ? 0 : (slopes[i - 1] + slopes[i]) / 2);
    }
    tangents.push(slopes[n - 2]);

    for (let i = 0; i < n - 1; i++) {
      if (slopes[i] === 0) {
        tangents[i] = tangents[i + 1] = 0;
        continue;
      }
      const a = tangents[i] / slopes[i];
      const b = tangents[i + 1] / slopes[i];
      const h = a * a + b * b;
      if (h > 9) {
        const t = 3 / Math.sqrt(h);
        tangents[i] = t * a * slopes[i];
        tangents[i + 1] = t * b * slopes[i];
      }
    }

    let d = `M${f(points[0][0])},${f(points[0][1])}`;
    for (let i = 0; i < n - 1; i++) {
      const [x0, y0] = points[i];
      const [x1, y1] = points[i + 1];
      const h = (x1 - x0) / 3;
      d += `C${f(x0 + h)},${f(y0 + tangents[i] * h)},${f(x1 - h)},${f(y1 - tangents[i + 1] * h)},${f(x1)},${f(y1)}`;
    }
    return d;
  }

  class SvgChart {
    constructor(container, options = {}) {
      this.container = container;
      this.id = `chart-${++instances}`;
      this.options = {
        margin: { top: 8, right: 12, bottom: 24, left: 48 },
        yTicks: 5,
        maxXTicks: 7,
        integerTicks: false,
        yFormat: (v) => v.toFixed(1),
        xLabel: (d) => d.label,
        tooltip: null, // (datum) => HTML string
        emptyText: "No data",
        ...options,
      };
      this.data = [];
      this.hoverIndex = -1;

      // The container (a fixed-height .chart-box) owns the size; the SVG only fills it.
      container.innerHTML =
        '<svg class="chart__svg" aria-hidden="true"></svg>' +
        '<div class="chart__tooltip" hidden></div>' +
        '<p class="chart__empty" hidden></p>';
      [this.svg, this.tooltipEl, this.emptyEl] = container.children;

      new ResizeObserver(() => this.draw()).observe(container);
      this.svg.addEventListener("pointermove", (event) => this.#onPointer(event));
      this.svg.addEventListener("pointerleave", () => this.#clearHover());
    }

    /** Replace the data (and optionally the empty-state text) and redraw. */
    setData(data, emptyText) {
      this.data = data;
      if (emptyText) this.options.emptyText = emptyText;
      this.draw();
    }

    draw() {
      const isEmpty = this.data.length === 0;
      this.emptyEl.hidden = !isEmpty;
      this.emptyEl.textContent = this.options.emptyText;
      this.svg.style.visibility = isEmpty ? "hidden" : "";
      if (isEmpty) return this.#clearHover();

      const { width, height } = this.container.getBoundingClientRect();
      if (!width || !height) return;

      const m = this.options.margin;
      this.box = {
        width,
        height,
        left: m.left,
        top: m.top,
        right: width - m.right,
        bottom: height - m.bottom,
        innerW: width - m.left - m.right,
        innerH: height - m.top - m.bottom,
      };
      const [lo, hi] = this.yExtent();
      this.domain = niceScale(lo, hi, this.options.yTicks, this.options.integerTicks);

      this.svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
      this.svg.innerHTML = this.#renderGrid() + this.#renderAxes() + this.renderPlot() + '<g class="chart__hover"></g>';

      if (this.hoverIndex >= 0) this.#showHover(Math.min(this.hoverIndex, this.data.length - 1));
    }

    /** Value → pixel y. */
    y(value) {
      const { box, domain } = this;
      return box.bottom - ((value - domain.min) / (domain.max - domain.min)) * box.innerH;
    }

    // ---- Template methods (override in subclasses) ---------------------------

    x() {
      throw new Error(`${this.constructor.name} must implement x()`);
    }

    indexAt() {
      return -1;
    }

    yExtent() {
      return [0, 1];
    }

    renderPlot() {
      return "";
    }

    renderHover() {
      return "";
    }

    // ---- Shared rendering -----------------------------------------------------

    #renderGrid() {
      const { box } = this;
      const lines = this.domain.ticks
        .map((t) => `<line x1="${box.left}" x2="${f(box.right)}" y1="${f(this.y(t))}" y2="${f(this.y(t))}"/>`)
        .join("");
      return `<g class="chart__grid">${lines}</g>`;
    }

    #renderAxes() {
      const { box, data, options } = this;
      const yLabels = this.domain.ticks
        .map(
          (t) =>
            `<text x="${box.left - 8}" y="${f(this.y(t))}" text-anchor="end" dominant-baseline="middle">${escapeText(options.yFormat(t))}</text>`,
        )
        .join("");

      // Evenly spaced X labels, always including the first and last (preserveStartEnd).
      const step = Math.max(1, Math.ceil(data.length / options.maxXTicks));
      const indexes = [];
      for (let i = 0; i < data.length; i += step) indexes.push(i);
      const last = data.length - 1;
      if (indexes.at(-1) !== last) {
        const MIN_LABEL_GAP_PX = 56;
        if (indexes.length > 1 && this.x(last) - this.x(indexes.at(-1)) < MIN_LABEL_GAP_PX) indexes.pop();
        indexes.push(last);
      }
      const xLabels = indexes
        .map(
          (i) =>
            `<text x="${f(this.x(i))}" y="${f(box.bottom + 16)}" text-anchor="middle">${escapeText(options.xLabel(data[i]))}</text>`,
        )
        .join("");

      return `<g class="chart__ticks">${yLabels}${xLabels}</g>`;
    }

    #onPointer(event) {
      if (!this.box) return;
      const index = this.indexAt(event.clientX - this.svg.getBoundingClientRect().left);
      if (index < 0) return this.#clearHover();
      this.hoverIndex = index;
      this.#showHover(index);
    }

    #showHover(index) {
      const layer = this.svg.querySelector(".chart__hover");
      if (layer) layer.innerHTML = this.renderHover(index);

      const html = this.options.tooltip?.(this.data[index]);
      if (!html) return;
      const tip = this.tooltipEl;
      tip.innerHTML = html;
      tip.hidden = false;

      const x = this.x(index);
      const width = tip.offsetWidth;
      const left = x + 12 + width > this.box.width ? x - 12 - width : x + 12;
      tip.style.transform = `translate(${Math.max(0, left)}px, ${this.box.top}px)`;
    }

    #clearHover() {
      this.hoverIndex = -1;
      this.tooltipEl.hidden = true;
      const layer = this.svg.querySelector(".chart__hover");
      if (layer) layer.innerHTML = "";
    }
  }

  S.charts.SvgChart = SvgChart;
  S.charts.helpers = { niceScale, monotonePath, f, escapeText };
})(window.Seismic);
