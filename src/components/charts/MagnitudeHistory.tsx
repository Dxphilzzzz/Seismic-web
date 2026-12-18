"use client";

/*
 * "Intensity History", as on the node's dashboard (MagnitudeHistoryView): the
 * estimated intensity (MMI from PGA, Worden et al. 2012, ≈ PEIS up to VII) of
 * the last 100 readings (≈ 200 s at one reading per 2 s), dashed lines at the
 * notice level (III) and the alarm level (IV), and VI. File name kept from
 * the earlier magnitude chart.
 */

import { useMemo } from "react";
import { motion } from "framer-motion";
import { TrendingUp } from "lucide-react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { SeismicHistoryEntry } from "@/types";
import { InfoButton } from "@/components/help/InfoButton";
import { cn, formatTime } from "@/utils";
import {
  ALERT_LEVEL,
  NOTICE_LEVEL,
  ROMAN,
  TONE_COLOR,
  mmiFromPga,
} from "@/utils/intensity";

const roman = (v: number) => ROMAN[Math.round(v) - 1] ?? "";

interface MagnitudeHistoryProps {
  history: SeismicHistoryEntry[];
  isDarkMode?: boolean;
}

export function MagnitudeHistory({
  history,
  isDarkMode = false,
}: MagnitudeHistoryProps) {
  const chartData = useMemo(
    () =>
      [...history]
        .reverse()
        .slice(-100)
        .map((reading) => ({
          time: formatTime(reading.timestamp),
          mmi: reading.pga == null ? 1 : mmiFromPga(reading.pga),
          pga: reading.pga,
          peis: reading.peis,
        })),
    [history],
  );

  let peak: (typeof chartData)[number] | null = null;
  for (const d of chartData)
    if (d.pga != null && (!peak || d.pga > (peak.pga ?? -1))) peak = d;
  const hasPga = peak !== null;
  const color = TONE_COLOR[peak?.peis?.tone ?? "WEAK"];
  const top = Math.max(6, Math.ceil(Math.max(...chartData.map((d) => d.mmi), 1)));

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.45 }}
      className={cn(
        "rounded-xl p-5",
        isDarkMode
          ? "border border-white/10 bg-[#475569]/90"
          : "border border-slate-200 bg-white/90 shadow-sm",
      )}
    >
      <div className="mb-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-accent-yellow/20 bg-accent-yellow/10">
            <TrendingUp className="h-5 w-5 text-accent-yellow" />
          </div>
          <div>
            <h2
              className={cn(
                "text-base font-semibold",
                isDarkMode ? "text-white" : "text-slate-900",
              )}
            >
              Intensity History
              <InfoButton term="history" label="intensity history" />
            </h2>
            <p
              className={cn(
                "text-xs",
                isDarkMode ? "text-gray-500" : "text-slate-500",
              )}
            >
              Estimated intensity (PEIS) from PGA - last 100 readings; dashed
              lines = notice (III) and alarm (IV)
            </p>
          </div>
        </div>
        {peak?.peis && peak.pga != null && (
          <div className="rounded-lg border border-accent-yellow/20 bg-accent-yellow/10 px-3 py-1.5 font-mono text-xs text-accent-yellow">
            Peak: PEIS {peak.peis.roman} · {peak.pga.toFixed(1)} gal
          </div>
        )}
      </div>

      <div className="h-64">
        {!hasPga ? (
          <div
            className={cn(
              "flex h-full items-center justify-center",
              isDarkMode ? "text-gray-600" : "text-slate-500",
            )}
          >
            <p className="text-sm">
              {chartData.length === 0
                ? "No history available yet..."
                : "Waiting for PGA from the node..."}
            </p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={chartData}
              margin={{ top: 5, right: 10, left: 0, bottom: 5 }}
            >
              <defs>
                <linearGradient id="magHistGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={color} stopOpacity={0.24} />
                  <stop offset="95%" stopColor={color} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={
                  isDarkMode ? "rgba(148,163,184,0.18)" : "rgba(15,23,42,0.12)"
                }
              />
              <XAxis
                dataKey="time"
                tick={{
                  fontSize: 10,
                  fill: isDarkMode ? "#94a3b8" : "#475569",
                }}
                tickLine={false}
                axisLine={false}
                interval="preserveStartEnd"
              />
              <YAxis
                tick={{
                  fontSize: 10,
                  fill: isDarkMode ? "#94a3b8" : "#475569",
                }}
                tickLine={false}
                axisLine={false}
                width={36}
                domain={[1, top]}
                ticks={Array.from({ length: top }, (_, i) => i + 1)}
                tickFormatter={(value) => roman(Number(value))}
              />
              <Tooltip
                contentStyle={{
                  background: isDarkMode ? "#0f172a" : "#fff",
                  border: isDarkMode
                    ? "1px solid rgba(148,163,184,0.2)"
                    : "1px solid rgba(148,163,184,0.5)",
                  borderRadius: 8,
                  color: isDarkMode ? "#e2e8f0" : "#0f172a",
                }}
                labelStyle={{
                  color: isDarkMode ? "#cbd5e1" : "#475569",
                  fontFamily: "JetBrains Mono",
                }}
                formatter={(_value, _name, item) => {
                  const d = item.payload as (typeof chartData)[number];
                  return [
                    `PEIS ${d.peis ? d.peis.roman : "-"}${d.pga != null ? ` · ${d.pga.toFixed(2)} gal` : ""}`,
                    "Intensity",
                  ];
                }}
              />
              <ReferenceLine
                y={NOTICE_LEVEL - 0.5}
                stroke={TONE_COLOR.WEAK}
                strokeDasharray="4 3"
                strokeOpacity={0.5}
              />
              <ReferenceLine
                y={ALERT_LEVEL - 0.5}
                stroke={TONE_COLOR.MODERATE}
                strokeDasharray="4 3"
                strokeOpacity={0.9}
              />
              <ReferenceLine
                y={5.5}
                stroke={TONE_COLOR.STRONG}
                strokeDasharray="4 3"
                strokeOpacity={0.7}
              />
              <Area
                type="monotone"
                dataKey="mmi"
                fill="url(#magHistGrad)"
                stroke="none"
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="mmi"
                stroke={color}
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>
    </motion.section>
  );
}
