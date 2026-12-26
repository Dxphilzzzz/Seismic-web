/*
 * The live waveform in Firebase (/wave): the node's 0.1–25 Hz X/Y/Z at about
 * 50 samples per second, one record per 2 seconds. Written by the node's
 * SIM/uplink/wave.py; the format is in FIREBASE_CONTRACT.md.
 *
 *   t = epoch ms of the first sample, d = ms from the first to the last sample,
 *   k = multiplier, v = base64 of int16 (little-endian): all x, all y, all z.
 *   m/s² = value × k × 1e-5
 */

export interface Trace {
  t: number[];
  x: number[];
  y: number[];
  z: number[];
  /** |a| = √(x² + y² + z²) */
  m: number[];
}

/** How much the node keeps in Firebase. */
export const WAVE_KEEP_MS = 600_000;

const UNIT = 1e-5;

/** One /wave record as samples, or null if it is not readable. */
export function decodeWave(value: unknown): Trace | null {
  const r = value as { t?: unknown; d?: unknown; k?: unknown; v?: unknown } | null;
  const t0 = Number(r?.t);
  const d = Number(r?.d);
  const scale = Number(r?.k) * UNIT;
  if (!r || typeof r.v !== "string" || !(t0 > 0) || !(d >= 0) || !(scale > 0)) return null;
  let raw: string;
  try {
    raw = atob(r.v);
  } catch {
    return null;
  }
  const n = Math.floor(raw.length / 6);
  if (n < 2 || raw.length !== n * 6) return null;
  const at = (i: number) =>
    (((raw.charCodeAt(2 * i) | (raw.charCodeAt(2 * i + 1) << 8)) << 16) >> 16) * scale;
  const out: Trace = { t: [], x: [], y: [], z: [], m: [] };
  for (let i = 0; i < n; i++) {
    const x = at(i);
    const y = at(n + i);
    const z = at(2 * n + i);
    out.t.push(t0 + (d * i) / (n - 1));
    out.x.push(x);
    out.y.push(y);
    out.z.push(z);
    out.m.push(Math.hypot(x, y, z));
  }
  return out;
}

/** Records in time order as one trace; those older than the last 10 minutes are left out. */
export function joinWave(records: Iterable<Trace>): Trace {
  const sorted = [...records].sort((a, b) => a.t[0] - b.t[0]);
  const last = sorted[sorted.length - 1];
  const from = last ? last.t[0] - WAVE_KEEP_MS : 0;
  const out: Trace = { t: [], x: [], y: [], z: [], m: [] };
  for (const r of sorted) {
    if (r.t[0] < from) continue;
    for (const key of ["t", "x", "y", "z", "m"] as const) out[key].push(...r[key]);
  }
  return out;
}
