/** What the node's own admin page shows, sent to /nodeAdmin (SIM/uplink/report.py). */

type Num = number | null | undefined;

/** The node's GET /api/status. Any part is null when that service is not running. */
export interface NodeStatus {
  now: number;
  node: { id: string; name: string; hostname: string };
  sensor: { online: boolean; last_reading: Num };
  acquisition: {
    stale: boolean;
    sensor_ok?: boolean;
    error?: string | null;
    range_g?: number;
    odr_hz?: Num;
    rate_hz?: Num;
    temp_c?: Num;
    overruns?: number;
    dropped?: number;
    sta_lta?: Num;
    triggered?: boolean;
    events_saved?: number;
    triggers_rejected?: number;
  } | null;
  gps: {
    stale: boolean;
    status: string;
    fix?: string;
    sats_used?: Num;
    sats_in_view?: Num;
    nmea_offset_ms?: Num;
  } | null;
  network: {
    stale: boolean;
    portal_running?: boolean;
    clients?: number;
    lan?: string | null;
    interfaces?: Record<string, { role: string; ipv4?: string[] }>;
    wan_dashboard?: boolean;
  } | null;
  uplink: { state: string; pending?: Num } | null;
  system: { cpu_temp_c: Num; uptime_s: Num; load_1m: Num; mem_total: Num; mem_available: Num };
  storage: { db_bytes: Num; disk_total: Num; disk_free: Num };
  time: { synced: boolean | null; timezone?: string };
}

export type RequirementStatus = "pass" | "gap" | "pending" | "review";

/** The node reports every 30 s: three missed reports = it does not answer. */
export const REPORT_TIMEOUT_MS = 100_000;

/** The node's GET /api/admin/specs. */
export interface NodeSpecs {
  now: number;
  headline: { label: string; value: string; sub: string }[];
  requirements: {
    no: number;
    name: string;
    required: string;
    value: string;
    status: RequirementStatus;
    note: string;
    /** Checked all the time by the node: a live gap is a fault now, not a known limitation. */
    live?: boolean;
  }[];
  groups: { title: string; items: { label: string; value: string }[] }[];
}

export type Period = "day" | "month" | "year";

export interface PeriodRow {
  period: string;
  coverage_pct: Num;
  events: number;
  weak: number;
  moderate: number;
  strong: number;
  events_per_30d: Num;
  max_magnitude: Num;
  max_pga_gal: Num;
  noise_gal: Num;
}

export type NodeSummary = { now: number } & Record<Period, PeriodRow[]>;

export interface NodeReport {
  /** Epoch ms of `status` (the node's clock). */
  updated: number;
  status: NodeStatus | null;
  specs: NodeSpecs | null;
  summary: NodeSummary | null;
}

export interface NodePlace {
  name: string;
  place: string;
}

export interface SavedLocation extends NodePlace {
  id: string;
}
