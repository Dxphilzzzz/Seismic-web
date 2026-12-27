"use client";

/* "Period Comparison": as the node's SummaryView (day / month / year, newest first). */
import { useState } from "react";
import { CalendarDays } from "lucide-react";
import type { NodeReport, Period, PeriodRow } from "@/types/node";
import { cn } from "@/utils";
import { EmptyNote, Panel, muted, strong } from "./Panel";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const periodLabel = (key: string) => {
  const [y, m, d] = key.split("-");
  if (d) return `${MONTHS[Number(m) - 1]} ${Number(d)}, ${y}`;
  return m ? `${MONTHS[Number(m) - 1]} ${y}` : y;
};
const fixed = (v: number | null | undefined, digits: number) => (v == null ? "-" : v.toFixed(digits));

const COLUMNS: { label: string; title?: string; color?: string; value: (r: PeriodRow) => string }[] = [
  { label: "Recording", title: "Share of the period the node was recording", value: (r) => `${fixed(r.coverage_pct, 0)}%` },
  { label: "Events", value: (r) => String(r.events) },
  { label: "W / M / S", title: "WEAK / MODERATE / STRONG", value: (r) => `${r.weak} / ${r.moderate} / ${r.strong}` },
  { label: "Per 30 days", title: "Events per 30 days of recording", value: (r) => fixed(r.events_per_30d, 1) },
  { label: "Max (m/s²)", title: "Strongest total acceleration, incl. gravity", color: "#EF4444", value: (r) => fixed(r.max_magnitude, 3) },
  { label: "Max PGA (gal)", title: "Peak ground acceleration, 0.1–25 Hz", color: "#F59E0B", value: (r) => fixed(r.max_pga_gal, 2) },
  { label: "Noise (gal)", title: "Typical background shaking (median PGA)", color: "#3B82F6", value: (r) => fixed(r.noise_gal, 2) },
];

export function PeriodPanel({
  report,
  isDarkMode = false,
}: {
  report: NodeReport | null | false;
  isDarkMode?: boolean;
}) {
  const [period, setPeriod] = useState<Period>("month");
  const summary = report ? report.summary : null;
  const rows = [...(summary?.[period] ?? [])].reverse();
  const line = isDarkMode ? "border-white/10" : "border-slate-200";

  return (
    <Panel
      icon={CalendarDays}
      color="#8B5CF6"
      title="Period Comparison"
      info="summary"
      subtitle={'Compare days, months or years. "Per 30 days" adjusts for time the node was not recording.'}
      aside={
        <div
          role="group"
          aria-label="Summary period"
          className={cn("flex gap-1 self-start rounded-lg border p-1", line, isDarkMode ? "bg-slate-800/50" : "bg-slate-100/70")}
        >
          {(["day", "month", "year"] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              aria-pressed={period === p}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors",
                period === p
                  ? isDarkMode
                    ? "bg-slate-700 text-sky-300"
                    : "bg-white text-[#5b48d6] shadow-sm"
                  : muted(isDarkMode),
              )}
            >
              {p}
            </button>
          ))}
        </div>
      }
      isDarkMode={isDarkMode}
    >
      {rows.length === 0 ? (
        <EmptyNote isDarkMode={isDarkMode}>
          {report === null
            ? "Loading…"
            : summary
              ? "No recorded hours yet."
              : "The node does not send its period summary yet."}
        </EmptyNote>
      ) : (
        <>
          {/* Phones: one card per period. */}
          <ul className="space-y-3 sm:hidden">
            {rows.map((r) => (
              <li key={r.period} className={cn("grid grid-cols-2 gap-x-3 gap-y-2 rounded-xl border p-3", line)}>
                <p className={cn("col-span-2 text-sm font-semibold", strong(isDarkMode))}>{periodLabel(r.period)}</p>
                {COLUMNS.map((c) => (
                  <div key={c.label}>
                    <p className={cn("text-[11px] font-semibold uppercase tracking-wide", muted(isDarkMode))}>{c.label}</p>
                    <p className={cn("font-mono text-sm", strong(isDarkMode))} style={{ color: c.color }}>{c.value(r)}</p>
                  </div>
                ))}
              </li>
            ))}
          </ul>
          <div className={cn("hidden max-h-[28rem] overflow-auto rounded-xl border sm:block", line)}>
            <table className="w-full min-w-[760px] text-sm">
              <thead className={cn("sticky top-0", isDarkMode ? "bg-slate-900" : "bg-slate-50")}>
                <tr>
                  {[{ label: "Period", title: undefined }, ...COLUMNS].map((c) => (
                    <th
                      key={c.label}
                      scope="col"
                      title={c.title}
                      className={cn("px-4 py-3 text-left text-[13px] font-medium uppercase tracking-wider", muted(isDarkMode))}
                    >
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.period} className={cn("border-t", line)}>
                    <th scope="row" className={cn("whitespace-nowrap px-4 py-3 text-left font-mono text-xs font-normal", muted(isDarkMode))}>
                      {periodLabel(r.period)}
                    </th>
                    {COLUMNS.map((c) => (
                      <td
                        key={c.label}
                        className={cn("whitespace-nowrap px-4 py-3 font-mono text-xs tabular-nums", strong(isDarkMode))}
                        style={{ color: c.color }}
                      >
                        {c.value(r)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Panel>
  );
}
