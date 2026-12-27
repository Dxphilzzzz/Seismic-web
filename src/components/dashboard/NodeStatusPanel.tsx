"use client";

/*
 * Admin "Node Status": the same three cards as the node's own admin page
 * (SIM/web/ui/assets/js/views/NodeStatusView.js; keep the rules in step), from
 * the report the node sends every 30 s. Without a report, only the heartbeat.
 */
import { Info, RadioTower } from "lucide-react";
import type { SensorWithState } from "@/types";
import type { NodeReport, NodeStatus } from "@/types/node";
import { cn, formatRelativeTime, formatTime } from "@/utils";
import { EmptyNote, Panel, inset, muted, strong } from "./Panel";

/** The node reports every 30 s: three missed reports = unreachable. */
const REPORT_TIMEOUT_MS = 100_000;

const COLOR = {
  green: "#22C55E",
  yellow: "#F59E0B",
  red: "#EF4444",
  blue: "#3B82F6",
  purple: "#8B5CF6",
};
type Tone = keyof typeof COLOR;

interface Card {
  id: string;
  name: string;
  sub: string;
  state: "online" | "warning" | "unreachable";
  badge: string;
  seen: string;
  metrics: { label: string; value: string; tone: Tone }[];
  note: string;
}

const MB = 1024 * 1024;
const bytes = (n?: number | null) =>
  n == null ? "-" : n >= 1024 * MB ? `${(n / 1024 / MB).toFixed(1)} GB` : `${Math.round(n / MB)} MB`;
const num = (n: number | null | undefined, digits: number, unit = "") =>
  n != null && Number.isFinite(n) ? `${n.toFixed(digits)}${unit}` : "-";
const uptime = (s?: number | null) => {
  if (s == null) return "-";
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`;
};

function gpsInfo(gps: NodeStatus["gps"]): { value: string; tone: Tone; offset: string } {
  if (!gps) return { value: "Not installed", tone: "yellow", offset: "-" };
  if (gps.stale) return { value: "Service stopped", tone: "red", offset: "-" };
  const ms = gps.nmea_offset_ms;
  const offset = ms != null ? `${ms > 0 ? "+" : ""}${ms} ms (rough)` : "-";
  switch (gps.status) {
    case "fix":
      return { value: `Fix ${String(gps.fix).toUpperCase()} · ${gps.sats_used ?? "?"} sats`, tone: "green", offset };
    case "no_fix":
      return { value: `No fix · ${gps.sats_in_view ?? 0} in view`, tone: "yellow", offset };
    case "no_data":
      return { value: "No module / no data", tone: "yellow", offset: "-" };
    case "disabled":
      return { value: "Disabled", tone: "yellow", offset: "-" };
    default:
      return { value: "No serial port", tone: "yellow", offset: "-" };
  }
}

function toCards(s: NodeStatus): Card[] {
  const { acquisition: acq, system: sys, storage: disk, network: net, time } = s;

  const sensorOk = Boolean(s.sensor.online && acq && !acq.stale && acq.sensor_ok !== false);
  const sensorWarn = sensorOk && ((acq?.overruns ?? 0) > 0 || (acq?.dropped ?? 0) > 0);

  const hot = (sys.cpu_temp_c ?? 0) >= 75;
  const diskLow = Boolean(disk.disk_total && disk.disk_free != null && disk.disk_free / disk.disk_total < 0.1);
  const memory =
    sys.mem_total && sys.mem_available != null
      ? `${Math.round(((sys.mem_total - sys.mem_available) / sys.mem_total) * 100)}% of ${bytes(sys.mem_total)}`
      : "-";

  const wan = Object.values(net?.interfaces ?? {}).find((i) => i.role === "wan");
  const portalOn = Boolean(net && !net.stale && net.portal_running);
  const synced = time.synced === true;
  const gps = gpsInfo(s.gps);

  return [
    {
      id: "sensor",
      name: "ADXL355 sensor",
      sub: acq ? `±${acq.range_g} g · ${num(acq.odr_hz, 0)} Hz ODR` : "acquisition service not running",
      state: sensorOk ? (sensorWarn ? "warning" : "online") : "unreachable",
      badge: sensorOk ? (sensorWarn ? "CHECK" : "ONLINE") : "NO DATA",
      seen: s.sensor.last_reading ? `Last reading: ${formatTime(s.sensor.last_reading)}` : "No readings stored yet",
      metrics: [
        { label: "Sample rate", value: num(acq?.rate_hz, 0, " Hz"), tone: "blue" },
        { label: "Chip temp", value: num(acq?.temp_c, 1, " °C"), tone: "yellow" },
        { label: "FIFO overruns", value: String(acq?.overruns ?? "-"), tone: acq?.overruns ? "red" : "green" },
        { label: "Dropped sets", value: String(acq?.dropped ?? "-"), tone: acq?.dropped ? "red" : "green" },
      ],
      note: acq?.error
        ? `Error: ${acq.error}`
        : acq
          ? `Trigger STA/LTA ${num(acq.sta_lta, 1)}${acq.triggered ? " (TRIGGERED)" : ""} · ${acq.events_saved ?? 0} events saved, ${acq.triggers_rejected ?? 0} rejected since start`
          : "",
    },
    {
      id: "node",
      name: s.node.name,
      sub: `${s.node.hostname} · ${s.node.id}`,
      state: hot || diskLow ? "warning" : "online",
      badge: hot ? "HOT" : diskLow ? "DISK LOW" : "ONLINE",
      seen: `Up ${uptime(sys.uptime_s)} · load ${num(sys.load_1m, 2)}`,
      metrics: [
        { label: "CPU temp", value: num(sys.cpu_temp_c, 1, " °C"), tone: hot ? "red" : "yellow" },
        { label: "Memory used", value: memory, tone: "purple" },
        { label: "SD card free", value: bytes(disk.disk_free), tone: diskLow ? "red" : "green" },
        { label: "Database", value: bytes(disk.db_bytes), tone: "blue" },
      ],
      note: `Readings waiting to be sent: ${s.uplink?.pending ?? "-"}`,
    },
    {
      id: "network",
      name: "Access point & time",
      sub: net?.lan ? `Portal on ${net.lan}` : "No access point detected",
      state: portalOn && synced ? "online" : "warning",
      badge: !synced ? "CLOCK" : portalOn ? "PORTAL ON" : "NO PORTAL",
      seen: synced ? `Clock synced (NTP) · ${time.timezone ?? ""}` : "Clock NOT synced: timestamps may be wrong",
      metrics: [
        { label: "Portal clients", value: net ? String(net.clients ?? 0) : "-", tone: "blue" },
        { label: "Portal", value: portalOn ? "Running" : "Off", tone: portalOn ? "green" : "red" },
        { label: "Internet (WAN)", value: wan ? (wan.ipv4?.[0] ?? "no address") : "none", tone: wan ? "green" : "yellow" },
        { label: "Time sync", value: synced ? "Synced" : "Not synced", tone: synced ? "green" : "red" },
        { label: "GPS", value: gps.value, tone: gps.tone },
        { label: "GPS vs clock", value: gps.offset, tone: "blue" },
      ],
      note: net?.wan_dashboard
        ? "Local dashboard also open on the router network (testing)"
        : "Local dashboard only on the access point",
    },
  ];
}

/** Only the 30-s heartbeat (/sensors): the node does not send its full status. */
const heartbeatCard = (sensor: SensorWithState, now: number): Card => ({
  id: sensor.id,
  name: sensor.name,
  sub: sensor.id,
  state: sensor.unreachable ? "unreachable" : "online",
  badge: sensor.unreachable ? "UNREACHABLE" : "ONLINE",
  seen: `Last seen: ${formatRelativeTime(sensor.lastSeen, now)}`,
  metrics: [],
  note: `Firmware ${sensor.firmware}. The node does not send its full status yet.`,
});

export function NodeStatusPanel({
  report,
  sensors,
  now,
  isDarkMode = false,
}: {
  report: NodeReport | null | false;
  sensors: SensorWithState[];
  /** Firebase server time. */
  now: number;
  isDarkMode?: boolean;
}) {
  let cards: Card[] = [];
  if (report && report.status) {
    cards =
      now - report.updated <= REPORT_TIMEOUT_MS
        ? toCards(report.status)
        : [
            {
              id: "node",
              name: report.status.node.name,
              sub: report.status.node.id,
              state: "unreachable",
              badge: "UNREACHABLE",
              seen: `Last report: ${formatRelativeTime(report.updated, now)}`,
              metrics: [],
              note: "The node is off, or it has no internet.",
            },
          ];
  } else if (report !== null) {
    cards = sensors.map((s) => heartbeatCard(s, now));
  }

  return (
    <Panel
      icon={RadioTower}
      color={COLOR.green}
      title="Node Status"
      info="nodeStatus"
      subtitle={
        report && report.status
          ? `Health of the Orange Pi node, sent every 30 s · updated ${formatRelativeTime(report.updated, now)}`
          : "Health of the Orange Pi node"
      }
      isDarkMode={isDarkMode}
    >
      {cards.length === 0 ? (
        <EmptyNote isDarkMode={isDarkMode}>
          {report === null ? "Loading node status…" : "No report from the node yet."}
        </EmptyNote>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map((card) => (
            <StatusCard key={card.id} card={card} isDarkMode={isDarkMode} />
          ))}
        </div>
      )}
    </Panel>
  );
}

function StatusCard({ card, isDarkMode }: { card: Card; isDarkMode: boolean }) {
  const color = { online: COLOR.green, warning: COLOR.yellow, unreachable: COLOR.red }[card.state];
  return (
    <article
      data-state={card.state}
      className={cn("rounded-xl border p-4", inset(isDarkMode))}
      style={
        card.state === "online"
          ? undefined
          : { borderColor: `${color}73`, ...(card.state === "unreachable" && { background: `${color}0f` }) }
      }
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={cn("truncate text-sm font-semibold", strong(isDarkMode))}>{card.name}</p>
          <p className={cn("truncate font-mono text-xs", muted(isDarkMode))}>{card.sub}</p>
        </div>
        <span
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-[11px] font-bold"
          style={{ color, borderColor: `${color}4d`, background: `${color}1a` }}
        >
          <span
            className={cn("h-2 w-2 rounded-full", card.state === "online" && "status-dot")}
            style={{ background: color }}
          />
          {card.badge}
        </span>
      </div>
      <p className={cn("mb-3 font-mono text-xs", muted(isDarkMode))}>{card.seen}</p>
      {card.metrics.length > 0 && (
        <dl className="grid grid-cols-2 gap-2">
          {card.metrics.map((m) => (
            <div
              key={m.label}
              className={cn(
                "min-w-0 rounded-lg border p-2.5",
                isDarkMode ? "border-white/10 bg-slate-900/60" : "border-slate-200 bg-white",
              )}
            >
              <dt className={cn("mb-1 text-xs", muted(isDarkMode))}>{m.label}</dt>
              <dd className="break-words font-mono text-sm font-bold" style={{ color: COLOR[m.tone] }}>
                {m.value}
              </dd>
            </div>
          ))}
        </dl>
      )}
      <p className={cn("mt-3 flex items-start gap-2 text-xs", muted(isDarkMode))}>
        <Info className="mt-px h-3.5 w-3.5 shrink-0" />
        <span>{card.note}</span>
      </p>
    </article>
  );
}
