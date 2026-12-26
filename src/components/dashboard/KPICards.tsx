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
import { InfoButton } from "@/components/help/InfoButton";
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
 * Current Intensity = PEIS from the newest reading's PGA; Strongest Event = the
 * detected event with the highest PGA (2026-12-18, expert review: the highest
 * single reading was often a knock or handling); events = the node's detected
 * events. Phones: 2 cards per row, labels and sub-text wrap.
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
  let top: SeismicEvent | null = null;
  for (const e of events) if (!top || e.pga > top.pga) top = e;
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
      info: ["peis", "intensity (PEIS)"],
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
      info: ["pga", "ground acceleration (PGA)"],
    },
    {
      id: "peak",
      label: "Strongest Event",
      value: top ? `PEIS ${top.peis.roman}` : "None",
      icon: TrendingUp,
      color: top ? TONE_COLOR[top.peis.tone] : "#F59E0B",
      sub: top
        ? `PGA ${top.pga.toFixed(1)} gal · ${formatTimestamp(top.start).split(" ").slice(0, 3).join(" ")} ${formatTime(top.start)}`
        : "No earthquake detected yet",
      info: ["peak", "the strongest event"],
    },
    {
      id: "events",
      label: "Total Events",
      value: events.length.toString(),
      icon: Database,
      color: "#3B82F6",
      sub: "Detected by the node",
      info: ["events", "total events"],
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
      info: ["event", "an event"],
    },
    {
      id: "health",
      label: "System Health",
      value: isConnected ? "ONLINE" : "OFFLINE",
      icon: Server,
      color: isConnected ? "#22C55E" : "#EF4444",
      sub: isConnected ? "New readings arrive" : "No new readings",
      info: ["health", "system health"],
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
        "mb-6 grid grid-cols-2 gap-3",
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
              "relative overflow-hidden rounded-[1.375rem] p-3 transition-shadow duration-200 hover:shadow-md sm:p-4",
              isDarkMode
                ? "border border-white/10 bg-[#475569]/90 text-slate-100"
                : "border border-[#ece6f7] bg-white text-[#2b2d42] shadow-sm",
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
                <InfoButton term={card.info[0]} label={card.info[1]} />
              </div>

              <p
                className={cn(
                  "mb-1.5 text-[13px] font-semibold uppercase tracking-[0.04em] sm:truncate sm:tracking-[0.08em]",
                  isDarkMode ? "text-slate-200" : "text-[#4a4e69]",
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
                  className="truncate font-mono text-lg font-bold tabular-nums sm:text-xl"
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
                  "mt-1 text-[13px] leading-snug sm:truncate",
                  isDarkMode ? "text-slate-300" : "text-[#646880]",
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
