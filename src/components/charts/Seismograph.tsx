"use client";

/*
 * Live Seismograph: the same display as the node's own dashboard
 * (SIM/web/ui/assets/js/charts/TraceChart.js + views/SeismographView.js).
 *
 * Show: Combined (default) = |a| of the three axes, drawn as a solid band from
 * -peak to +peak of each pixel column, centred like the axis traces; All 3 =
 * Z (vertical), Y, X (horizontal) stacked; Z only. Each trace is centred on zero
 * and auto-scaled to its peak in the window (scale printed in gal), dashed time
 * lines, a min/max envelope per pixel column on a <canvas>. The readout shows the
 * newest PGA and its PEIS intensity; traces turn yellow at PEIS IV–V, red at VI+.
 *
 * Difference from the node: Firebase gets ONE reading per 2 s (the peak of
 * each window, x/y/z at that peak, gravity included), not the node's 50 Hz
 * band-passed stream. Gravity / DC is removed here by subtracting each axis'
 * mean over the window, so the traces look the same but are coarser.
 *
 * The right edge is the newest reading (the node's clock), never Date.now().
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Activity } from "lucide-react";
import type { SeismicHistoryEntry } from "@/types";
import { cn } from "@/utils";
import { TONE_COLOR } from "@/utils/intensity";

const GAP_MS = 7_000; // > 3 missing 2-s readings breaks the line
const MIN_SCALE = 0.002; // m/s² (0.2 gal): quiet noise still looks like a trace
const STEPS = [5, 10, 15, 30, 60, 120, 300].map((s) => s * 1000);
const SILENT_AFTER_MS = 15_000;

type Mode = "combined" | "all" | "z";
type Key = "x" | "y" | "z" | "m";
interface Channel {
  key: Key;
  label: string;
  sub: string;
  /** |a| is never negative: draw a solid band -peak..+peak per pixel column. */
  mirror?: boolean;
}

const MODES: Record<Mode, Channel[]> = {
  combined: [{ key: "m", label: "Combined", sub: "X+Y+Z", mirror: true }],
  all: [
    { key: "z", label: "Z", sub: "Vertical" },
    { key: "y", label: "Y", sub: "Horizontal" },
    { key: "x", label: "X", sub: "Horizontal" },
  ],
  z: [{ key: "z", label: "Z", sub: "Vertical" }],
};

interface Trace {
  t: number[];
  x: number[];
  y: number[];
  z: number[];
  m: number[];
}

interface DrawState {
  trace: Trace;
  windowMs: number;
  end: number;
  channels: Channel[];
  color: string | null;
  message: string;
  dark: boolean;
}

const two = (n: number) => String(n).padStart(2, "0");

/** Readings in the window, oldest first, each axis minus its window mean. */
function buildTrace(history: SeismicHistoryEntry[], windowMs: number): Trace {
  const sorted = [...history].sort((a, b) => a.timestamp - b.timestamp);
  const end = sorted.length ? sorted[sorted.length - 1].timestamp : 0;
  const rows = sorted.filter((r) => r.timestamp >= end - windowMs);
  const mean = (k: "x" | "y" | "z") =>
    rows.reduce((s, r) => s + r[k], 0) / Math.max(rows.length, 1);
  const mx = mean("x");
  const my = mean("y");
  const mz = mean("z");
  const x = rows.map((r) => r.x - mx);
  const y = rows.map((r) => r.y - my);
  const z = rows.map((r) => r.z - mz);
  return {
    t: rows.map((r) => r.timestamp),
    x,
    y,
    z,
    m: rows.map((_, i) => Math.hypot(x[i], y[i], z[i])),
  };
}

function paint(canvas: HTMLCanvasElement, W: number, H: number, s: DrawState) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const dpr = window.devicePixelRatio || 1;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  if (W < 50 || s.message) return;

  const colors = {
    line: s.color || (s.dark ? "#f1f5f9" : "#0f172a"),
    grid: "#3b82f6",
    rule: s.dark ? "rgba(148,163,184,0.15)" : "rgba(15,23,42,0.1)",
    label: s.dark ? "#60a5fa" : "#2563eb",
    tick: s.dark ? "#94a3b8" : "#475569",
    font: getComputedStyle(canvas).fontFamily,
  };

  const labelW = W < 480 ? 66 : 92;
  const axisH = 18;
  const plotX = labelW;
  const plotW = W - labelW - 4;
  const rowH = (H - axisH) / s.channels.length;
  const { windowMs, end, trace } = s;
  const start = end - windowMs;
  const xOf = (t: number) => plotX + ((t - start) / windowMs) * plotW;

  // ---- Time lines and labels -------------------------------------------------
  const step =
    STEPS.find((st) => (st / windowMs) * plotW >= 56) ?? STEPS[STEPS.length - 1];
  ctx.save();
  ctx.strokeStyle = colors.grid;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.fillStyle = colors.tick;
  ctx.font = `10px ${colors.font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  for (let t = Math.ceil(start / step) * step; t <= end; t += step) {
    const x = Math.round(xOf(t)) + 0.5;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H - axisH);
    ctx.stroke();
    const d = new Date(t);
    const text =
      step < 60_000
        ? `${two(d.getMinutes())}:${two(d.getSeconds())}`
        : `${two(d.getHours())}:${two(d.getMinutes())}`;
    ctx.globalAlpha = 1;
    if (x > plotX + 14 && x < W - 14) ctx.fillText(text, x, H - axisH + 4);
    ctx.globalAlpha = 0.55;
  }
  ctx.restore();

  // ---- Rows: separators, names, traces -----------------------------------------
  const t = trace.t;
  s.channels.forEach((channel, row) => {
    const top = row * rowH;
    const textMid = top + rowH / 2;
    const mid = textMid;
    const values = trace[channel.key];

    ctx.strokeStyle = colors.rule;
    ctx.lineWidth = 1;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(0, Math.round(top + rowH) - 0.5);
    ctx.lineTo(W, Math.round(top + rowH) - 0.5);
    ctx.stroke();

    let peak = 0;
    for (const v of values) peak = Math.max(peak, Math.abs(v));
    const scale = Math.max(peak, MIN_SCALE);
    const amp = (rowH / 2) * 0.9;

    ctx.fillStyle = colors.label;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.font = `600 ${W < 480 ? 11 : 13}px ${colors.font}`;
    ctx.fillText(channel.label, 4, textMid - 7);
    ctx.fillStyle = colors.tick;
    ctx.font = `10px ${colors.font}`;
    const range = `±${(scale * 100).toFixed(scale < 0.1 ? 2 : 1)} gal`;
    ctx.fillText(`${channel.sub} ${range}`, 4, textMid + 8);

    ctx.save();
    ctx.beginPath();
    ctx.rect(plotX, top, plotW + 4, rowH);
    ctx.clip();
    ctx.strokeStyle = colors.line;
    ctx.lineWidth = 1;
    ctx.lineJoin = "round";
    if (channel.mirror) {
      // Solid band: one vertical stroke per pixel column, -peak .. +peak.
      ctx.beginPath();
      let barCol: number | null = null;
      let colPeak = 0;
      const flushBar = () => {
        if (barCol === null) return;
        const h = Math.max((colPeak / scale) * amp, 0.5);
        ctx.moveTo(barCol, mid - h);
        ctx.lineTo(barCol, mid + h);
      };
      for (let i = 0; i < t.length; i++) {
        const x = Math.floor(xOf(t[i])) + 0.5;
        if (x !== barCol) {
          flushBar();
          barCol = x;
          colPeak = 0;
        }
        colPeak = Math.max(colPeak, Math.abs(values[i]));
      }
      flushBar();
      ctx.stroke();
      ctx.restore();
      return;
    }
    ctx.beginPath();
    let col: number | null = null;
    let lo = 0;
    let hi = 0;
    let last = 0;
    let prevT = -Infinity;
    const yOf = (v: number) => mid - (v / scale) * amp;
    const flush = () => {
      if (col === null) return;
      ctx.lineTo(col, yOf(lo));
      ctx.lineTo(col, yOf(hi));
      ctx.lineTo(col, yOf(last));
    };
    for (let i = 0; i < t.length; i++) {
      const v = values[i];
      const x = Math.floor(xOf(t[i])) + 0.5;
      if (t[i] - prevT > GAP_MS) {
        flush();
        col = x;
        lo = hi = last = v;
        ctx.moveTo(x, yOf(v));
      } else if (x !== col) {
        flush();
        col = x;
        lo = hi = last = v;
        ctx.lineTo(x, yOf(v));
      } else {
        if (v < lo) lo = v;
        if (v > hi) hi = v;
        last = v;
      }
      prevT = t[i];
    }
    flush();
    ctx.stroke();
    ctx.restore();
  });
}

interface SeismographProps {
  history: SeismicHistoryEntry[];
  /** The newest reading: its PGA and PEIS are the readout. */
  live: SeismicHistoryEntry | null;
  isDarkMode?: boolean;
}

export function Seismograph({
  history,
  live,
  isDarkMode = false,
}: SeismographProps) {
  const [windowMinutes, setWindowMinutes] = useState(5);
  const [mode, setMode] = useState<Mode>("combined");
  const [frozen, setFrozen] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sizeRef = useRef({ w: 0, h: 0 });
  const stateRef = useRef<DrawState | null>(null);

  const peis = live?.peis ?? null;
  const status = peis?.tone ?? "WEAK";
  const color = TONE_COLOR[status];
  const windowMs = windowMinutes * 60_000;
  const trace = useMemo(() => buildTrace(history, windowMs), [history, windowMs]);
  const end = trace.t.length ? trace.t[trace.t.length - 1] : 0;
  const message = history.length === 0 ? "Waiting for data..." : "";
  const silent = end > 0 && now - end > SILENT_AFTER_MS;

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 5_000);
    return () => window.clearInterval(id);
  }, []);

  // Redraw on new data / settings (not while frozen).
  useEffect(() => {
    if (frozen) return;
    stateRef.current = {
      trace,
      windowMs,
      end,
      channels: MODES[mode],
      color: status === "WEAK" ? null : color,
      message,
      dark: isDarkMode,
    };
    const canvas = canvasRef.current;
    const { w, h } = sizeRef.current;
    if (canvas && stateRef.current) paint(canvas, w, h, stateRef.current);
  }, [trace, windowMs, end, mode, status, color, message, isDarkMode, frozen]);

  // Keep the canvas sharp at the box size; repaint the last state on resize.
  useEffect(() => {
    const box = boxRef.current;
    const canvas = canvasRef.current;
    if (!box || !canvas) return;
    const resize = () => {
      const w = box.clientWidth;
      const h = box.clientHeight;
      if (w === sizeRef.current.w && h === sizeRef.current.h) return;
      sizeRef.current = { w, h };
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      if (stateRef.current) paint(canvas, w, h, stateRef.current);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(box);
    resize();
    return () => observer.disconnect();
  }, []);

  const selectClass = cn(
    "rounded-lg border px-2.5 py-1.5 text-xs outline-none focus:ring-2 focus:ring-sky-500",
    isDarkMode
      ? "border-slate-700 bg-slate-800 text-slate-200"
      : "border-slate-200 bg-white text-slate-700",
  );
  const fieldClass = cn(
    "flex items-center gap-2 text-xs font-medium",
    isDarkMode ? "text-slate-300" : "text-slate-600",
  );

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.3 }}
      className={cn(
        "mb-4 rounded-2xl p-4 sm:p-5",
        isDarkMode
          ? "border border-white/10 bg-slate-900/80 shadow-sm shadow-black/20"
          : "border border-slate-200 bg-white/90 shadow-sm",
      )}
    >
      <div className="mb-5 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-accent-green/20 bg-accent-green/10">
            <Activity className="h-5 w-5 text-accent-green" />
          </div>
          <div>
            <h2
              className={cn(
                "text-base font-semibold",
                isDarkMode ? "text-white" : "text-slate-900",
              )}
            >
              Live Seismograph
            </h2>
            <p
              className={cn(
                "text-xs",
                isDarkMode ? "text-gray-500" : "text-slate-500",
              )}
            >
              Ground acceleration X/Y/Z, one reading per 2 s (gravity
              removed)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <label className={fieldClass}>
            Time window:
            <select
              aria-label="Waveform time window"
              value={windowMinutes}
              onChange={(e) => setWindowMinutes(Number(e.target.value))}
              className={selectClass}
            >
              <option value={1}>1 min</option>
              <option value={2}>2 mins</option>
              <option value={5}>5 mins</option>
              <option value={10}>10 mins</option>
            </select>
          </label>
          <label className={fieldClass}>
            Show:
            <select
              aria-label="Seismograph traces"
              value={mode}
              onChange={(e) => setMode(e.target.value as Mode)}
              className={selectClass}
            >
              <option value="combined">Combined</option>
              <option value="all">All 3 (X, Y, Z)</option>
              <option value="z">Z only</option>
            </select>
          </label>
          <label className={fieldClass}>
            <input
              type="checkbox"
              checked={frozen}
              onChange={(e) => setFrozen(e.target.checked)}
            />
            Freeze
          </label>
          <LegendItem color={TONE_COLOR.WEAK} label="PEIS I–III" isDarkMode={isDarkMode} />
          <LegendItem color={TONE_COLOR.MODERATE} label="PEIS IV–V" isDarkMode={isDarkMode} />
          <LegendItem color={TONE_COLOR.STRONG} label="PEIS VI+" isDarkMode={isDarkMode} />
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <span className="font-mono text-xs uppercase tracking-widest text-gray-500">
          PGA
        </span>
        <span
          className="font-mono text-3xl font-bold tabular-nums"
          style={{ color }}
        >
          {live?.pga != null ? live.pga.toFixed(2) : "-"}
        </span>
        <span className="text-sm text-gray-500">gal</span>
        <span className="h-2 w-2 rounded-full" style={{ background: color }} />
        <span className="font-mono text-xs font-bold" style={{ color }}>
          {peis ? `PEIS ${peis.roman} · ${peis.name}` : "-"}
        </span>
        {silent && (
          <span className="text-xs text-gray-500">No new data from the sensor</span>
        )}
      </div>

      <div
        ref={boxRef}
        className={cn(
          "relative h-72 overflow-hidden rounded-md border lg:h-[22rem]",
          isDarkMode ? "border-white/10" : "border-slate-200",
        )}
      >
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={`Live seismograph, last ${windowMinutes} minutes, ${peis ? `PEIS ${peis.roman}` : "no intensity yet"}`}
          className="absolute inset-0 block h-full w-full"
        />
        {message && (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-gray-500">
            {message}
          </div>
        )}
      </div>
    </motion.section>
  );
}

function LegendItem({
  color,
  label,
  isDarkMode = false,
}: {
  color: string;
  label: string;
  isDarkMode?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-2",
        isDarkMode ? "text-gray-400" : "text-slate-500",
      )}
    >
      <span className="h-2 w-2 rounded-full" style={{ background: color }} />
      <span className="text-xs">{label}</span>
    </div>
  );
}
