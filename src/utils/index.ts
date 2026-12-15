import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { format } from "date-fns";
import type {
  SeismicHistoryEntry,
  SeismicEvent,
  AlertLevel,
  AnalyticsData,
  IntensityStatus,
} from "@/types";

export const SENSOR_TIMEOUT_MS = 60_000;
export const NORMAL_THRESHOLD = 10.5;
export const STRONG_THRESHOLD = 12;

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function normalizeTimestamp(
  timestamp: number | undefined | null,
): number {
  if (!timestamp || Number.isNaN(timestamp)) return Date.now();
  return timestamp < 10_000_000_000 ? timestamp * 1000 : timestamp;
}

export function classifyMagnitude(magnitude: number): IntensityStatus {
  if (magnitude >= STRONG_THRESHOLD) return "STRONG";
  if (magnitude >= NORMAL_THRESHOLD) return "MODERATE";
  return "WEAK";
}

export function formatTimestamp(timestamp: number): string {
  try {
    return format(
      new Date(normalizeTimestamp(timestamp)),
      "MMM dd, yyyy HH:mm:ss",
    );
  } catch {
    return "-";
  }
}

export function formatTime(timestamp: number): string {
  try {
    return format(new Date(normalizeTimestamp(timestamp)), "HH:mm:ss");
  } catch {
    return "-";
  }
}

export function formatRelativeTime(
  timestamp: number,
  now = Date.now(),
): string {
  const diff = Math.max(0, now - normalizeTimestamp(timestamp));
  const seconds = Math.floor(diff / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function getStatusColor(status: IntensityStatus): string {
  switch (status) {
    case "WEAK":
      return "text-accent-green";
    case "MODERATE":
      return "text-accent-yellow";
    case "STRONG":
      return "text-accent-red";
    default:
      return "text-white";
  }
}

export function getStatusBg(status: IntensityStatus): string {
  switch (status) {
    case "WEAK":
      return "bg-accent-green/10 border-accent-green/30 text-accent-green";
    case "MODERATE":
      return "bg-accent-yellow/10 border-accent-yellow/30 text-accent-yellow";
    case "STRONG":
      return "bg-accent-red/10 border-accent-red/30 text-accent-red";
    default:
      return "bg-white/10 border-white/20 text-white";
  }
}

export function getMagnitudeColor(magnitude: number): string {
  if (magnitude >= STRONG_THRESHOLD) return "#EF4444";
  if (magnitude >= NORMAL_THRESHOLD) return "#F59E0B";
  return "#22C55E";
}

export function getAlertLevel(magnitude: number): AlertLevel {
  if (magnitude >= STRONG_THRESHOLD) {
    return {
      level: "HIGH",
      message: "HIGH SEISMIC ACTIVITY DETECTED",
      description:
        "Strong seismic waves recorded. Immediate attention required. Alert all monitoring personnel.",
      color: "#EF4444",
    };
  }
  if (magnitude >= NORMAL_THRESHOLD) {
    return {
      level: "MODERATE",
      message: "MODERATE SEISMIC ACTIVITY",
      description:
        "Elevated seismic activity detected. Monitor situation closely for escalation.",
      color: "#F59E0B",
    };
  }
  return {
    level: "NORMAL",
    message: "NORMAL CONDITIONS",
    description:
      "All seismic readings within normal parameters. System operating nominally.",
    color: "#22C55E",
  };
}

/**
 * Same as the node's dashboard (SeismicModel.analytics):
 * average / peak / lowest = PGA (gal) of the loaded readings;
 * daily / hourly / most frequent intensity = detected EVENTS, not readings.
 */
export function computeAnalytics(
  history: SeismicHistoryEntry[],
  events: SeismicEvent[],
  now = Date.now(),
): AnalyticsData {
  let sum = 0;
  let n = 0;
  let peak = -Infinity;
  let lowest = Infinity;
  for (const r of history) {
    if (r.pga == null) continue;
    sum += r.pga;
    n += 1;
    peak = Math.max(peak, r.pga);
    lowest = Math.min(lowest, r.pga);
  }

  const counts = new Map<number, number>();
  let daily = 0;
  let hourly = 0;
  for (const e of events) {
    counts.set(e.peis.level, (counts.get(e.peis.level) ?? 0) + 1);
    if (e.start > now - 86_400_000) daily += 1;
    if (e.start > now - 3_600_000) hourly += 1;
  }
  // Most frequent level; on a tie, the higher level.
  const top = [...counts.entries()].sort(([la, a], [lb, b]) => b - a || lb - la)[0];
  const mostFrequent = top ? events.find((e) => e.peis.level === top[0])!.peis : null;

  return {
    averagePga: n ? sum / n : null,
    peakPga: n ? peak : null,
    lowestPga: n ? lowest : null,
    dailyEventCount: daily,
    eventsPerHour: hourly,
    mostFrequentIntensity: mostFrequent,
  };
}

/** Columns of the node dashboard's export (SIM/web/ui/assets/js/utils/exporter.js). */
const EXPORT_HEADERS = [
  "Timestamp",
  "PEIS",
  "PGA (gal)",
  "Total accel. (m/s2)",
  "App status",
  "X",
  "Y",
  "Z",
];

interface ExportRow {
  timestamp: number;
  pga: number | null;
  peis: { roman: string } | null;
  magnitude: number;
  status: IntensityStatus;
  x: number;
  y: number;
  z: number;
}

/** Events are exported by when they began, like the node's event log. */
const eventRow = (e: SeismicEvent): ExportRow => ({ ...e, timestamp: e.start });

function toExportRows(rows: (SeismicHistoryEntry | SeismicEvent)[]): ExportRow[] {
  return rows.map((r) => ("start" in r ? eventRow(r) : r));
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

const csvCell = (value: string) =>
  /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;

export function exportCSV(
  data: (SeismicHistoryEntry | SeismicEvent)[],
  { isoTime = false } = {},
): void {
  const time = isoTime
    ? (ts: number) => new Date(ts).toISOString()
    : formatTimestamp;
  const rows = toExportRows(data).map((d) => [
    time(d.timestamp),
    d.peis ? d.peis.roman : "",
    d.pga == null ? "" : d.pga.toFixed(2),
    d.magnitude.toFixed(4),
    d.status,
    d.x.toFixed(4),
    d.y.toFixed(4),
    d.z.toFixed(4),
  ]);
  const csv = [EXPORT_HEADERS, ...rows]
    .map((r) => r.map(csvCell).join(","))
    .join("\n");
  download(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
    `seismic-events-${format(new Date(), "yyyyMMdd-HHmmss")}.csv`,
  );
}

export async function exportExcel(
  data: (SeismicHistoryEntry | SeismicEvent)[],
): Promise<void> {
  const XLSX = await import("xlsx");
  const ws = XLSX.utils.json_to_sheet(
    toExportRows(data).map((d) => ({
      Timestamp: formatTimestamp(d.timestamp),
      PEIS: d.peis ? d.peis.roman : "",
      "PGA (gal)": d.pga ?? "",
      "Total accel. (m/s2)": d.magnitude,
      "App status": d.status,
      X: d.x,
      Y: d.y,
      Z: d.z,
    })),
    { header: EXPORT_HEADERS },
  );
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Seismic Events");
  XLSX.writeFile(
    wb,
    `seismic-events-${format(new Date(), "yyyyMMdd-HHmmss")}.xlsx`,
  );
}
