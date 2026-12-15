"use client";

import { motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  Clock,
  Database,
  Server,
  TrendingUp,
} from "lucide-react";
import type { SeismicEvent, SeismicHistoryEntry } from "@/types";
import { cn, formatTime, formatTimestamp, getStatusBg } from "@/utils";
import { TONE_COLOR } from "@/utils/intensity";

interface KPICardsProps {
  role?: "public" | "admin";
  liveData: SeismicHistoryEntry | null;
  history: SeismicHistoryEntry[];
  events: SeismicEvent[];
  isConnected: boolean;
  isLoading: boolean;
  isDarkMode?: boolean;
}

/*
 * Same cards as the node's dashboard (SIM/web/ui KpiView): intensity first.
 * Current Intensity = PEIS from the newest reading's PGA; Peak Intensity = the
 * loaded reading with the highest PGA; events = the node's detected events.
 */
export function KPICards({
  role = "public",
  liveData,
  history,
  events,
  isConnected,
  isLoading,
  isDarkMode = false,
}: KPICardsProps) {
  let peak: SeismicHistoryEntry | null = null;
  for (const r of history)
    if (r.pga != null && (!peak || r.pga > (peak.pga ?? -1))) peak = r;
  const since = history.length ? history[history.length - 1].timestamp : null;
  const lastEvent = events[0];
  const live = liveData?.peis ?? null;
  const noPga = history.length > 0 && !history.some((r) => r.pga != null);

  const allCards = [
    {
      id: "intensity",
      label: "Current Intensity",
      value: live ? `PEIS ${live.roman}` : "-",
      icon: AlertTriangle,
      color: live ? TONE_COLOR[live.tone] : "#22C55E",
      sub: live
        ? live.name
        : noPga
          ? "Waiting for PGA from the node"
          : "PHIVOLCS scale, estimated from PGA",
      badge: true,
      status: live?.tone,
    },
    {
      id: "pga",
      label: "Ground Acceleration (PGA)",
      value: liveData?.pga != null ? liveData.pga.toFixed(2) : "-",
      icon: Activity,
      color: live ? TONE_COLOR[live.tone] : "#3B82F6",
      sub: "gal · gravity removed",
      title:
        "Peak ground acceleration of the last 2 s, 0.1–25 Hz, gravity removed. 1 gal = 1 cm/s².",
    },
    {
      id: "peak",
      label: "Peak Intensity",
      value: peak?.peis ? `PEIS ${peak.peis.roman}` : "-",
      icon: TrendingUp,
      color: peak?.peis ? TONE_COLOR[peak.peis.tone] : "#F59E0B",
      sub:
        peak && peak.pga != null
          ? `PGA ${peak.pga.toFixed(2)} gal at ${formatTime(peak.timestamp)}` +
            (since ? ` · since ${formatTime(since)}` : "")
          : "Waiting for readings",
    },
    {
      id: "events",
      label: "Total Events",
      value: events.length.toString(),
      icon: Database,
      color: "#3B82F6",
      sub: "Detected by the node",
    },
    {
      id: "lastEvent",
      label: "Last Event",
      value: lastEvent ? formatTime(lastEvent.start) : "-",
      icon: Clock,
      color: "#8B5CF6",
      sub: lastEvent
        ? `${formatTimestamp(lastEvent.start).split(" ").slice(0, 3).join(" ")} · PEIS ${lastEvent.peis.roman}`
        : "No events recorded",
    },
    {
      id: "health",
      label: "System Health",
      value: isConnected ? "ONLINE" : "OFFLINE",
      icon: Server,
      color: isConnected ? "#22C55E" : "#EF4444",
      sub: isConnected ? "Firebase connected" : "Connection lost",
    },
  ];

  const cards =
    role === "public"
      ? allCards.filter((card) =>
          ["intensity", "pga", "peak", "health"].includes(card.id),
        )
      : allCards;

  return (
    <div
      className={cn(
        "mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2",
        role === "public" ? "lg:grid-cols-4" : "lg:grid-cols-3 2xl:grid-cols-6",
      )}
    >
      {cards.map((card, index) => {
        const Icon = card.icon;
        return (
          <motion.div
            key={card.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: index * 0.05 }}
            className={cn(
              "relative overflow-hidden rounded-2xl p-4 transition-shadow duration-200 hover:shadow-md",
              isDarkMode
                ? "border border-white/10 bg-[#475569]/90 text-slate-100"
                : "border border-slate-200 bg-white/90 text-slate-800 shadow-sm",
              card.id === "intensity" &&
                live?.tone === "STRONG" &&
                "alert-strong",
            )}
          >
            <div
              className="absolute inset-0 opacity-5"
              style={{
                background: `radial-gradient(ellipse at top right, ${card.color}, transparent 70%)`,
              }}
            />

            <div className="relative">
              <div className="mb-2.5 flex items-center justify-between">
                <div
                  className="flex h-7 w-7 items-center justify-center rounded-lg"
                  style={{
                    background: `${card.color}18`,
                    border: `1px solid ${card.color}30`,
                  }}
                >
                  <Icon className="h-3.5 w-3.5" style={{ color: card.color }} />
                </div>
                {isLoading && (
                  <span className="h-2 w-2 animate-pulse rounded-full bg-accent-blue/50" />
                )}
              </div>

              <p
                className={cn(
                  "mb-1.5 truncate text-[11px] font-semibold uppercase tracking-[0.12em]",
                  isDarkMode ? "text-slate-200" : "text-slate-600",
                )}
              >
                {card.label}
              </p>

              {card.badge && card.status ? (
                <div
                  className={cn(
                    "inline-flex items-center rounded-md border px-2 py-1 font-mono text-sm font-bold",
                    getStatusBg(card.status),
                  )}
                >
                  {card.value}
                </div>
              ) : (
                <p
                  className="truncate font-mono text-xl font-bold tabular-nums"
                  style={{ color: card.color }}
                >
                  {isLoading ? (
                    <span className="animate-pulse text-gray-600">...</span>
                  ) : (
                    card.value
                  )}
                </p>
              )}

              <p
                title={"title" in card ? card.title : undefined}
                className={cn(
                  "mt-1 truncate text-xs",
                  isDarkMode ? "text-slate-300" : "text-slate-500",
                )}
              >
                {card.sub}
              </p>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
