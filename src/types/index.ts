import type { PeisInfo } from "@/utils/intensity";

/** One /readings record (see FIREBASE_CONTRACT.md). */
export interface SeismicReading {
  /** TOTAL acceleration incl. gravity, m/s² (≈ 9.78 at rest). Not a Richter magnitude. */
  magnitude: number;
  status: "WEAK" | "MODERATE" | "STRONG";
  x: number;
  y: number;
  z: number;
  timestamp: number;
  /** Band-limited PGA (0.1–25 Hz, gravity removed), gal: the highest of the 2-s window.
   *  Optional: only sent once the node's `firebase.send_pga_events` is on. */
  pga?: number;
}

export interface SeismicHistoryEntry extends Omit<SeismicReading, "pga"> {
  id: string;
  pga: number | null;
  /** PEIS intensity estimated from pga (null without pga). */
  peis: PeisInfo | null;
}

/** One /events record: an earthquake-like event detected by the node (STA/LTA). */
export interface SeismicEventRecord {
  start: number;
  end: number;
  /** The strongest second */
  timestamp: number;
  pga: number;
  magnitude: number;
  status: "WEAK" | "MODERATE" | "STRONG";
  x: number;
  y: number;
  z: number;
}

export interface SeismicEvent extends SeismicEventRecord {
  id: string;
  durationS: number;
  peis: PeisInfo;
}

export type IntensityStatus = "WEAK" | "MODERATE" | "STRONG";

export interface AlertLevel {
  level: "NORMAL" | "MODERATE" | "HIGH";
  message: string;
  description: string;
  color: string;
}

export interface AnalyticsData {
  /** PGA (gal) of the loaded readings; null when none carries a PGA. */
  averagePga: number | null;
  peakPga: number | null;
  lowestPga: number | null;
  /** Detected EVENTS, not readings. */
  dailyEventCount: number;
  eventsPerHour: number;
  mostFrequentIntensity: PeisInfo | null;
}

export interface ChartDataPoint {
  time: string;
  magnitude: number;
  x: number;
  y: number;
  z: number;
  timestamp: number;
  status?: IntensityStatus;
  pga: number | null;
}

export interface SensorNode {
  id: string;
  name: string;
  lastSeen: number;
  online: boolean;
  batteryVoltage: number;
  solarVoltage: number;
  firmware: string;
}

export interface SensorWithState extends SensorNode {
  computedOnline: boolean;
  unreachable: boolean;
  ageMs: number;
}

export interface AlertEvent {
  id: string;
  sensorId: string;
  sensorName?: string;
  type: "offline" | "recovered";
  timestamp: number;
}

export interface AdminToast {
  id: string;
  sensorId: string;
  message: string;
  type: "offline" | "recovered";
  timestamp: number;
}

export type AnnouncementTone = "info" | "maintenance" | "warning";

export interface Announcement {
  id: string;
  title: string;
  message: string;
  tone: AnnouncementTone;
  /** Visible to the public (stored as `published` and `active`). */
  active: boolean;
  createdAt: number;
  updatedAt: number;
}

export type AnnouncementInput = Pick<
  Announcement,
  "title" | "message" | "tone" | "active"
>;

export interface ActivityLogEntry {
  id: string;
  type:
    | "announcement_created"
    | "announcement_updated"
    | "announcement_removed"
    | "location_changed";
  message: string;
  timestamp: number;
  actor: string;
}
