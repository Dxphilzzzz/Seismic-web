"use client";

/*
 * Live Seismograph: the same display as the node's own dashboard
 * (SIM/web/ui/assets/js/charts/TraceChart.js + views/SeismographView.js).
 *
 * Show: All 3 (default) = HNZ (Z, vertical), HNN (Y) and HNE (X, horizontal)
 * stacked, named by channel code (HN = accelerometer) without a station name;
 * Z only; Combined = |a| of the three axes, drawn as a solid band from -peak to
 * +peak of each pixel column, centred like the axis traces. Each trace is centred on zero
 * and auto-scaled to its peak in the window (scale printed in gal), dashed time
 * lines, a min/max envelope per pixel column on a <canvas>. The readout shows the
 * newest PGA and its PEIS intensity; traces turn yellow at PEIS IV–V, red at VI+.
 *
 * Data (2026-12-26): the node's own 0.1–25 Hz waveform at ~50 samples/s from
 * /wave (hooks/useWave.ts), the same samples its dashboard draws. They arrive in
 * 2-second pieces; the right edge moves forward smoothly in between (not with
 * "reduce motion"). Without a fresh waveform the chart falls back to the readings:
 * ONE per 2 s (the peak of each window), each axis minus its mean, so coarser.
 *
 * The right edge is the newest sample (the node's clock), never Date.now().
 *
 * Interactive, like the node's (2026-12-18, expert request): drag sideways to
 * look back, pinch or Ctrl + wheel to zoom (MIN_SPAN_MS up to the time window),
 * tap or hover for a cursor with the time and each trace's value, double-tap /
 * "Back to live" / Esc to follow the newest reading again; arrows and +/- when
 * the chart has focus. touch-action: pan-y keeps vertical page scrolling.
 * Leaving the right edge pauses the view (this replaced the Freeze box).
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Activity } from "lucide-react";
import type { SeismicHistoryEntry } from "@/types";
import { cn } from "@/utils";
import { TONE_COLOR } from "@/utils/intensity";
import { InfoButton } from "@/components/help/InfoButton";
import { useLang } from "@/i18n/LangContext";
import { useWave } from "@/hooks/useWave";
import type { Trace } from "@/lib/wave";

const GAP_MS = 7_000; // > 3 missing 2-s readings breaks the line
const WAVE_GAP_MS = 1_500; // the same for the waveform (as on the node)
const MIN_SCALE = 0.002; // m/s² (0.2 gal): quiet noise still looks like a trace
const STEPS = [1, 2, 5, 10, 15, 30, 60, 120, 300].map((s) => s * 1000);
const SILENT_AFTER_MS = 15_000;
const MIN_SPAN_MS = 20_000; // ~10 readings at one per 2 s
const WAVE_MIN_SPAN_MS = 5_000;
const TICK_MS = 100; // smooth scrolling of the live waveform
const MAX_BEHIND_MS = 6_000; // further behind the newest sample than this: jump
const TAP_PX = 6;
const DOUBLE_TAP_MS = 320;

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
    { key: "z", label: "HNZ", sub: "Z Vertical" },
    { key: "y", label: "HNN", sub: "Y Horizontal" },
    { key: "x", label: "HNE", sub: "X Horizontal" },
  ],
  z: [{ key: "z", label: "HNZ", sub: "Z Vertical" }],
};

interface DrawState {
  trace: Trace;
  windowMs: number;
  end: number;
  channels: Channel[];
  color: string | null;
  message: string;
  dark: boolean;
  cursor: number | null;
  gapMs: number;
}

interface Geom {
  plotX: number;
  plotW: number;
  start: number;
  windowMs: number;
}

/** First index i with t[i] >= x (t ascending). */
function lowerBound(t: number[], x: number) {
  let lo = 0;
  let hi = t.length;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (t[m] < x) lo = m + 1;
    else hi = m;
  }
  return lo;
}

function nearest(t: number[], x: number) {
  const i = lowerBound(t, x);
  if (i <= 0) return 0;
  if (i >= t.length) return t.length - 1;
  return x - t[i - 1] <= t[i] - x ? i - 1 : i;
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

function paint(canvas: HTMLCanvasElement, W: number, H: number, s: DrawState): Geom | null {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const dpr = window.devicePixelRatio || 1;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  if (W < 50 || s.message) return null;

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
  const { windowMs, end, trace, gapMs } = s;
  const start = end - windowMs;
  const xOf = (t: number) => plotX + ((t - start) / windowMs) * plotW;

  // ---- Time lines and labels -------------------------------------------------
  const step =
    STEPS.find((st) => (st / windowMs) * plotW >= 64) ?? STEPS[STEPS.length - 1];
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
        ? `${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`
        : `${two(d.getHours())}:${two(d.getMinutes())}`;
    ctx.globalAlpha = 1;
    if (x > plotX + 14 && x < W - 14) ctx.fillText(text, x, H - axisH + 4);
    ctx.globalAlpha = 0.55;
  }
  ctx.restore();

  // ---- Rows: separators, names, traces -----------------------------------------
  const t = trace.t;
  const first = lowerBound(t, start - gapMs);
  const stop = lowerBound(t, end + gapMs);
  const shownFirst = lowerBound(t, start);
  const shownStop = lowerBound(t, end + 1);
  const cursorIdx =
    s.cursor !== null && s.cursor >= start && s.cursor <= end && t.length ? nearest(t, s.cursor) : -1;
  const valueTag = (v: number, top: number, x: number) => {
    const text = `${(v * 100).toFixed(2)} gal`;
    ctx.save();
    ctx.font = `600 11px ${colors.font}`;
    const w = ctx.measureText(text).width + 10;
    const bx = x + 6 + w > W ? x - 6 - w : x + 6;
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = s.dark ? "#0f172a" : "#ffffff";
    ctx.strokeStyle = colors.tick;
    ctx.fillRect(bx, top + 4, w, 18);
    ctx.strokeRect(bx + 0.5, top + 4.5, w - 1, 17);
    ctx.globalAlpha = 1;
    ctx.fillStyle = colors.line;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(text, bx + 5, top + 13);
    ctx.restore();
  };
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
    for (let i = shownFirst; i < shownStop; i++) peak = Math.max(peak, Math.abs(values[i]));
    const scale = Math.max(peak, MIN_SCALE);
    const amp = (rowH / 2) * 0.9;

    ctx.fillStyle = colors.label;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.font = `600 ${W < 480 ? 11 : 13}px ${colors.font}`;
    ctx.fillText(channel.label, 4, textMid - 14);
    ctx.fillStyle = colors.tick;
    ctx.font = `10px ${colors.font}`;
    const range = `±${(scale * 100).toFixed(scale < 0.1 ? 2 : 1)} gal`;
    ctx.fillText(channel.sub, 4, textMid + 1);
    ctx.fillText(range, 4, textMid + 14);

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
      for (let i = first; i < stop; i++) {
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
      if (cursorIdx >= 0) valueTag(values[cursorIdx], top, xOf(t[cursorIdx]));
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
    for (let i = first; i < stop; i++) {
      const v = values[i];
      const x = Math.floor(xOf(t[i])) + 0.5;
      if (t[i] - prevT > gapMs) {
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
    if (cursorIdx >= 0) valueTag(values[cursorIdx], top, xOf(t[cursorIdx]));
  });

  // ---- Tap / hover cursor: a line + the time of the nearest reading -----------
  if (cursorIdx >= 0) {
    const x = Math.round(xOf(t[cursorIdx])) + 0.5;
    ctx.save();
    ctx.strokeStyle = colors.tick;
    ctx.lineWidth = 1;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H - axisH);
    ctx.stroke();
    const d = new Date(t[cursorIdx]);
    const label = `${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}${
      gapMs === WAVE_GAP_MS ? `.${Math.floor(d.getMilliseconds() / 100)}` : ""
    }`;
    ctx.font = `600 11px ${colors.font}`;
    const w = ctx.measureText(label).width + 10;
    const bx = Math.min(Math.max(x - w / 2, plotX), W - w - 2);
    ctx.fillStyle = colors.tick;
    ctx.fillRect(bx, H - axisH, w, axisH);
    ctx.fillStyle = s.dark ? "#0f172a" : "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, bx + w / 2, H - axisH / 2);
    ctx.restore();
  }
  return { plotX, plotW, start, windowMs };
}

/**
 * The waveform arrives in 2-second pieces. The right edge follows the newest
 * sample at normal speed in between, so the trace scrolls instead of jumping.
 */
function useWaveEdge(newest: number) {
  const [edge, setEdge] = useState(newest);
  const newestRef = useRef(newest);
  newestRef.current = newest;
  const active = newest > 0;
  useEffect(() => {
    if (!active) return;
    const jump = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let before = performance.now();
    const id = window.setInterval(() => {
      const at = performance.now();
      const passed = at - before;
      before = at;
      setEdge((e) => {
        const target = newestRef.current;
        if (jump || e > target) return target;
        if (target - e > MAX_BEHIND_MS) return target - 2_000;
        return Math.min(target, e + passed);
      });
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [active]);
  // Not started yet, or far behind (first load, back from another tab).
  return newest - edge > MAX_BEHIND_MS || edge > newest ? newest : edge;
}

type Gesture =
  | { type: "pan"; dt: number }
  | { type: "zoom"; factor: number; at: number | null }
  | { type: "live" };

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
  const [mode, setMode] = useState<Mode>("all");
  const [now, setNow] = useState(() => Date.now());
  // View: follow = right edge on the newest reading; span = zoomed width (null = the time window).
  const [view, setView] = useState<{ follow: boolean; span: number | null; end: number }>({
    follow: true,
    span: null,
    end: 0,
  });
  const [cursor, setCursor] = useState<number | null>(null);
  const { t: tr } = useLang();
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sizeRef = useRef({ w: 0, h: 0 });
  const stateRef = useRef<DrawState | null>(null);
  const geomRef = useRef<Geom | null>(null);

  const peis = live?.peis ?? null;
  const status = peis?.tone ?? "WEAK";
  const color = TONE_COLOR[status];
  const windowMs = windowMinutes * 60_000;
  const newestReading = live?.timestamp ?? 0;
  const wave = useWave(boxRef, windowMs, newestReading);
  const peaks = useMemo(() => buildTrace(history, windowMs), [history, windowMs]);
  const trace = wave ?? peaks;
  const gapMs = wave ? WAVE_GAP_MS : GAP_MS;
  const minSpan = wave ? WAVE_MIN_SPAN_MS : MIN_SPAN_MS;
  const lastSample = trace.t.length ? trace.t[trace.t.length - 1] : 0;
  const waveEnd = useWaveEdge(wave ? lastSample : 0);
  /** The live right edge. */
  const newest = wave ? waveEnd : lastSample;
  const oldest = trace.t.length ? trace.t[0] : 0;
  const span = view.span ?? windowMs;
  // Paused: stay put, but not past the newest reading nor before the oldest one.
  const end = view.follow ? newest : Math.min(newest, Math.max(view.end, oldest + span));
  const isLive = view.follow && view.span === null;
  const message = history.length === 0 ? "Waiting for data..." : "";
  const silent = newestReading > 0 && now - newestReading > SILENT_AFTER_MS;

  const gesture = useCallback(
    (g: Gesture) => {
      if (g.type === "live") {
        setView({ follow: true, span: null, end: 0 });
        setCursor(null);
        return;
      }
      if (!newest) return;
      setView((v) => {
        let s = v.span ?? windowMs;
        let e = v.follow ? newest : Math.min(newest, Math.max(v.end, oldest + s));
        if (g.type === "zoom" && Number.isFinite(g.factor) && g.factor > 0) {
          const next = Math.min(windowMs, Math.max(minSpan, s * g.factor));
          const at = g.at != null && Number.isFinite(g.at) ? g.at : e - s / 2;
          const frac = Math.min(1, Math.max(0, (at - (e - s)) / s));
          e = at + (1 - frac) * next; // keep the time under the fingers in place
          s = next;
        } else if (g.type === "pan" && Number.isFinite(g.dt)) {
          e += g.dt;
        }
        return { follow: e >= newest, span: s >= windowMs ? null : s, end: Math.min(e, newest) };
      });
    },
    [newest, oldest, windowMs, minSpan],
  );
  const gestureRef = useRef(gesture);
  gestureRef.current = gesture;

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 5_000);
    return () => window.clearInterval(id);
  }, []);

  // Redraw on new data / settings / view.
  useEffect(() => {
    stateRef.current = {
      trace,
      windowMs: span,
      end,
      channels: MODES[mode],
      color: status === "WEAK" ? null : color,
      message,
      dark: isDarkMode,
      cursor,
      gapMs,
    };
    const canvas = canvasRef.current;
    const { w, h } = sizeRef.current;
    if (canvas && stateRef.current) geomRef.current = paint(canvas, w, h, stateRef.current);
  }, [trace, span, end, mode, status, color, message, isDarkMode, cursor, gapMs]);

  // Touch, mouse, wheel and keyboard on the chart (same gestures as the node's TraceChart).
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const emit = (g: Gesture) => gestureRef.current(g);
    const timeAt = (x: number) => {
      const g = geomRef.current;
      return g ? g.start + ((x - g.plotX) / g.plotW) * g.windowMs : null;
    };
    const pos = (e: { clientX: number; clientY: number }) => {
      const r = c.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const pts = new Map<number, { x: number; y: number }>();
    let drag: { x: number; start: number; moved: boolean } | null = null;
    let pinch: { dist: number; mid: number } | null = null;
    let lastTap = 0;
    const pair = () => {
      const [a, b] = [...pts.values()];
      return { dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, mid: (a.x + b.x) / 2 };
    };
    const down = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      try {
        c.setPointerCapture(e.pointerId);
      } catch {}
      const p = pos(e);
      pts.set(e.pointerId, p);
      if (pts.size === 1) drag = { x: p.x, start: p.x, moved: false };
      else if (pts.size === 2) {
        pinch = pair();
        drag = null;
      }
    };
    const move = (e: PointerEvent) => {
      const p = pos(e);
      if (!pts.has(e.pointerId)) {
        if (e.pointerType === "mouse") setCursor(timeAt(p.x));
        return;
      }
      pts.set(e.pointerId, p);
      const g = geomRef.current;
      if (!g) return;
      if (pinch && pts.size >= 2) {
        const nowPair = pair();
        emit({ type: "zoom", factor: pinch.dist / nowPair.dist, at: timeAt(nowPair.mid) });
        emit({ type: "pan", dt: (-(nowPair.mid - pinch.mid) / g.plotW) * g.windowMs });
        pinch = nowPair;
      } else if (drag) {
        if (!drag.moved && Math.abs(p.x - drag.start) < TAP_PX) return;
        drag.moved = true;
        emit({ type: "pan", dt: (-(p.x - drag.x) / g.plotW) * g.windowMs });
        drag.x = p.x;
      }
    };
    const up = (e: PointerEvent) => {
      if (!pts.has(e.pointerId)) return;
      pts.delete(e.pointerId);
      if (drag && !drag.moved && e.type === "pointerup") {
        const t = performance.now();
        if (t - lastTap < DOUBLE_TAP_MS) {
          lastTap = 0;
          emit({ type: "live" });
        } else {
          lastTap = t;
          setCursor(timeAt(pos(e).x));
        }
      }
      drag = null;
      if (pts.size < 2) pinch = null;
      if (pts.size === 1) {
        const [p] = [...pts.values()];
        drag = { x: p.x, start: p.x, moved: true }; // keep panning with the finger left
      }
    };
    const leave = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && !pts.size) setCursor(null);
    };
    // Ctrl/⌘ + wheel (and a trackpad pinch) zooms; a sideways wheel pans; a plain wheel scrolls the page.
    const wheel = (e: WheelEvent) => {
      const g = geomRef.current;
      if (!g) return;
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const d = Math.max(-50, Math.min(50, e.deltaY));
        emit({ type: "zoom", factor: Math.exp(d * 0.01), at: timeAt(pos(e).x) });
      } else if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        e.preventDefault();
        emit({ type: "pan", dt: (e.deltaX / g.plotW) * g.windowMs });
      }
    };
    const key = (e: KeyboardEvent) => {
      const g = geomRef.current;
      if (!g) return;
      const mid = g.start + g.windowMs / 2;
      const map: Record<string, Gesture> = {
        ArrowLeft: { type: "pan", dt: -g.windowMs * 0.1 },
        ArrowRight: { type: "pan", dt: g.windowMs * 0.1 },
        "+": { type: "zoom", factor: 0.8, at: mid },
        "=": { type: "zoom", factor: 0.8, at: mid },
        "-": { type: "zoom", factor: 1.25, at: mid },
        End: { type: "live" },
        Escape: { type: "live" },
      };
      const g2 = map[e.key];
      if (!g2) return;
      e.preventDefault();
      emit(g2);
    };
    c.addEventListener("pointerdown", down);
    c.addEventListener("pointermove", move);
    c.addEventListener("pointerup", up);
    c.addEventListener("pointercancel", up);
    c.addEventListener("pointerleave", leave);
    c.addEventListener("wheel", wheel, { passive: false });
    c.addEventListener("keydown", key);
    return () => {
      c.removeEventListener("pointerdown", down);
      c.removeEventListener("pointermove", move);
      c.removeEventListener("pointerup", up);
      c.removeEventListener("pointercancel", up);
      c.removeEventListener("pointerleave", leave);
      c.removeEventListener("wheel", wheel);
      c.removeEventListener("keydown", key);
    };
  }, []);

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
      if (stateRef.current) geomRef.current = paint(canvas, w, h, stateRef.current);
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
              <InfoButton term="seismograph" label="the seismograph" />
            </h2>
            <p
              className={cn(
                "text-xs",
                isDarkMode ? "text-gray-500" : "text-slate-500",
              )}
            >
              {wave
                ? "Ground shaking in every direction, live · 0.1–25 Hz filter"
                : "Ground acceleration X/Y/Z, one reading per 2 s (gravity removed)"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <label className={fieldClass}>
            Time window:
            <select
              aria-label="Waveform time window"
              value={windowMinutes}
              onChange={(e) => {
                setWindowMinutes(Number(e.target.value));
                gesture({ type: "live" });
              }}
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
              <option value="all">All 3 (X, Y, Z)</option>
              <option value="z">Z only</option>
              <option value="combined">Combined</option>
            </select>
          </label>
          <button
            type="button"
            aria-pressed={!isLive}
            onClick={() =>
              isLive ? setView({ follow: false, span: null, end: newest }) : gesture({ type: "live" })
            }
            className={cn(
              "rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
              !isLive
                ? "border-[#6d5ae6] bg-[#6d5ae6] text-white"
                : isDarkMode
                  ? "border-slate-700 bg-slate-800 text-slate-200"
                  : "border-slate-200 bg-white text-slate-700",
            )}
          >
            {isLive ? "Pause" : "Back to live"}
          </button>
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
          tabIndex={0}
          aria-label={`Seismograph, ${Math.round(span / 1000)} seconds shown, ${isLive ? "live" : "paused"}, ${peis ? `PEIS ${peis.roman}` : "no intensity yet"}`}
          className="absolute inset-0 block h-full w-full cursor-grab touch-pan-y select-none active:cursor-grabbing focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#6d5ae6]"
        />
        {message && (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-gray-500">
            {message}
          </div>
        )}
      </div>
      <p className={cn("mt-2 text-center text-[13px]", isDarkMode ? "text-slate-400" : "text-[#646880]")}>
        {tr("trace.hint")}
      </p>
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
