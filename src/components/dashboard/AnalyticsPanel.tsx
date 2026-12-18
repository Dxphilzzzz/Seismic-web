"use client";

import { motion } from "framer-motion";
import {
  Activity,
  BarChart2,
  Clock,
  Tag,
  TrendingDown,
  TrendingUp,
  Zap,
} from "lucide-react";
import type { SeismicEvent, SeismicHistoryEntry } from "@/types";
import { InfoButton } from "@/components/help/InfoButton";
import { cn, computeAnalytics, getStatusBg } from "@/utils";

interface AnalyticsPanelProps {
  history: SeismicHistoryEntry[];
  events: SeismicEvent[];
  isDarkMode?: boolean;
}

const gal = (v: number | null) => (v == null ? "-" : v.toFixed(2));

/** Same tiles as the node's dashboard: PGA of the readings, counts of detected events. */
export function AnalyticsPanel({
  history,
  events,
  isDarkMode = false,
}: AnalyticsPanelProps) {
  const analytics = computeAnalytics(history, events);
  const most = analytics.mostFrequentIntensity;
  const empty = history.length === 0;
  const metrics = [
    {
      label: "Average PGA",
      value: gal(analytics.averagePga),
      icon: Activity,
      color: "#3B82F6",
      unit: "gal",
    },
    {
      label: "Peak PGA",
      value: gal(analytics.peakPga),
      icon: TrendingUp,
      color: "#EF4444",
      unit: "gal",
    },
    {
      label: "Lowest PGA",
      value: gal(analytics.lowestPga),
      icon: TrendingDown,
      color: "#22C55E",
      unit: "gal",
    },
    {
      label: "Daily Event Count",
      value: analytics.dailyEventCount.toString(),
      icon: Zap,
      color: "#F59E0B",
      unit: "events / 24h",
    },
    {
      label: "Events Per Hour",
      value: analytics.eventsPerHour.toString(),
      icon: Clock,
      color: "#8B5CF6",
      unit: "events / hr",
    },
    {
      label: "Most Frequent Intensity",
      value: most ? `PEIS ${most.roman}` : "None",
      icon: Tag,
      color: "#22C55E",
      unit: "of detected events",
      isBadge: true,
    },
  ];

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.5 }}
      className={cn(
        "mb-4 rounded-2xl p-4 sm:p-5",
        isDarkMode
          ? "border border-white/10 bg-slate-800/80"
          : "border border-slate-200 bg-white/90 shadow-sm",
      )}
    >
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-purple-500/20 bg-purple-500/10">
          <BarChart2 className="h-5 w-5 text-purple-400" />
        </div>
        <div>
          <h2
            className={cn(
              "text-base font-semibold",
              isDarkMode ? "text-white" : "text-slate-900",
            )}
          >
            Analytics Summary
            <InfoButton term="analytics" label="the analytics" />
          </h2>
          <p
            className={cn(
              "text-xs",
              isDarkMode ? "text-gray-500" : "text-slate-500",
            )}
          >
            From the last {history.length} readings and {events.length}{" "}
            recorded events
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 2xl:grid-cols-6">
        {metrics.map((metric, index) => {
          const Icon = metric.icon;
          return (
            <motion.div
              key={metric.label}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.55 + index * 0.04 }}
              className={cn(
                "rounded-xl border p-3",
                isDarkMode
                  ? "border-white/10 bg-slate-900/60"
                  : "border-slate-200 bg-slate-50",
              )}
            >
              <div
                className="mb-2 flex h-7 w-7 items-center justify-center rounded-lg"
                style={{
                  background: `${metric.color}15`,
                  border: `1px solid ${metric.color}25`,
                }}
              >
                <Icon className="h-3.5 w-3.5" style={{ color: metric.color }} />
              </div>
              <p
                className={cn(
                  "mb-1.5 text-[11px] font-medium",
                  isDarkMode ? "text-gray-500" : "text-slate-500",
                )}
              >
                {metric.label}
              </p>
              {metric.isBadge ? (
                <span
                  className={cn(
                    "inline-flex rounded border px-2 py-0.5 font-mono text-xs font-bold",
                    most
                      ? getStatusBg(most.tone)
                      : isDarkMode
                        ? "border-white/10 text-slate-400"
                        : "border-slate-200 text-slate-500",
                  )}
                >
                  {empty ? "-" : metric.value}
                </span>
              ) : (
                <>
                  <p
                    className="font-mono text-xl font-bold tabular-nums"
                    style={{ color: metric.color }}
                  >
                    {empty ? "-" : metric.value}
                  </p>
                  <p className="mt-1 text-xs text-gray-600">{metric.unit}</p>
                </>
              )}
            </motion.div>
          );
        })}
      </div>
    </motion.section>
  );
}
