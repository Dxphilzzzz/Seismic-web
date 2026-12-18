/*
 * Intensity: the same rules as the node's dashboard
 * (SIM/web/ui/assets/js/utils/intensity.js). Keep the two in step.
 *
 *  peis()  PHIVOLCS Earthquake Intensity Scale (I–X) estimated from the
 *          band-limited PGA (gravity removed, gal) the node sends as `pga`:
 *          Worden et al. (2012) PGA → MMI (USGS ShakeMap), then PEIS ≈ MMI
 *          (JICA–MMDA–PHIVOLCS 2004: PEIS VIII = MMI VIII–IX, IX = X–XI,
 *          X = XII). An estimate, ± ½ level. See SIM/workflow/MAGNITUDE_RRL.md.
 *
 * The app's WEAK / MODERATE / STRONG (total acceleration incl. gravity,
 * 10.5 / 12 m/s²) stays in utils/index.ts for the mobile app's rule.
 */

import type { IntensityStatus } from "@/types";

export const PEIS_NAMES = [
  "Scarcely Perceptible",
  "Slightly Felt",
  "Weak",
  "Moderately Strong",
  "Strong",
  "Very Strong",
  "Destructive",
  "Very Destructive",
  "Devastating",
  "Completely Devastating",
] as const;

export const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"] as const;

/** Alarm modal + sound from this PEIS level up (user decision 2026-12-15: PEIS IV). */
export const ALERT_LEVEL = 4;
/** Silent "shaking felt" notice from this level up. */
export const NOTICE_LEVEL = 3;

export interface PeisInfo {
  level: number;
  roman: string;
  name: string;
  /** Colour group: WEAK = I–III, MODERATE = IV–V, STRONG = VI+ */
  tone: IntensityStatus;
  mmi?: number;
}

export const TONE_COLOR: Record<IntensityStatus, string> = {
  WEAK: "#22C55E",
  MODERATE: "#F59E0B",
  STRONG: "#EF4444",
};

/** Worden et al. (2012), PGA in cm/s² (gal), three segments (USGS ShakeLib wgrw12). */
export function mmiFromPga(pgaGal: number): number {
  const l = Math.log10(Math.max(pgaGal, 1e-3));
  const mmi = l < 0.14 ? 1.71 + 2.08 * l : l < 1.57 ? 1.78 + 1.55 * l : -1.6 + 3.7 * l;
  return Math.min(12, Math.max(1, mmi));
}

/** MMI (rounded) → PEIS level 1..10. */
function peisFromMmi(mmi: number): number {
  const m = Math.round(mmi);
  if (m <= 7) return Math.max(1, m);
  if (m <= 9) return 8;
  if (m <= 11) return 9;
  return 10;
}

export function peisInfo(level: number): PeisInfo {
  return {
    level,
    roman: ROMAN[level - 1],
    name: PEIS_NAMES[level - 1],
    tone: level <= 3 ? "WEAK" : level <= 5 ? "MODERATE" : "STRONG",
  };
}

/** PEIS estimate from band-limited PGA (gal); null without a PGA. */
export function peis(pgaGal: number | null | undefined): PeisInfo | null {
  if (pgaGal == null || !Number.isFinite(Number(pgaGal))) return null;
  const mmi = mmiFromPga(Number(pgaGal));
  return { ...peisInfo(peisFromMmi(mmi)), mmi };
}

/** Two newest readings at most this far apart = consecutive 2-s windows. */
export const CONSECUTIVE_MS = 4_500;

/**
 * Sustained level (rejects knocks), shared by the alarm and the "Right now"
 * card: the highest PEIS level BOTH of the 2 newest readings reach, if they
 * come from consecutive 2-s windows (the node's own page uses 2 of the last
 * 3 one-second readings). history is newest first. peak = the stronger one.
 */
export function sustained<T extends { timestamp: number; pga: number | null; peis: PeisInfo | null }>(
  history: T[],
): { level: number; peak: T | undefined } {
  const [a, b] = history;
  if (!a || !b || a.timestamp - b.timestamp > CONSECUTIVE_MS) return { level: 0, peak: a };
  const level = Math.min(a.peis?.level ?? 0, b.peis?.level ?? 0);
  return { level, peak: (a.pga ?? -1) >= (b.pga ?? -1) ? a : b };
}
