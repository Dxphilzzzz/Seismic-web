"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  FileSpreadsheet,
  Search,
  Table2,
} from "lucide-react";
import type { IntensityStatus, SeismicEvent } from "@/types";
import {
  cn,
  exportCSV,
  exportExcel,
  formatTimestamp,
  getStatusBg,
} from "@/utils";
import { Bantay } from "@/components/help/Bantay";
import { InfoButton } from "@/components/help/InfoButton";

interface EventTableProps {
  /** Events detected by the node (/events), newest first. */
  events: SeismicEvent[];
  isDarkMode?: boolean;
}

type SortKey = "start" | "peis" | "pga" | "durationS" | "magnitude" | "x" | "y" | "z";
type SortDir = "asc" | "desc";

const PAGE_SIZE = 10;

const sortValue = (e: SeismicEvent, key: SortKey) =>
  key === "peis" ? e.peis.level : e[key];

/*
 * Same columns as the node's event log: Started, Intensity (PEIS from PGA),
 * PGA, Duration, Total acceleration (the apps' magnitude), X, Y, Z. The 500 Hz
 * waveform files stay on the node (its offline dashboard has the download).
 * Phones (< 640 px): one small card per event instead of the wide table
 * (2026-12-18, expert review); an empty log shows Bantay keeping watch.
 */
export function EventTable({ events, isDarkMode = false }: EventTableProps) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"ALL" | IntensityStatus>("ALL");
  const [sortKey, setSortKey] = useState<SortKey>("start");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    const searchText = search.trim().toLowerCase();
    return events
      .filter((row) => filter === "ALL" || row.peis.tone === filter)
      .filter((row) => {
        if (!searchText) return true;
        return (
          `peis ${row.peis.roman}`.toLowerCase().includes(searchText) ||
          row.peis.name.toLowerCase().includes(searchText) ||
          row.magnitude.toFixed(4).includes(searchText) ||
          formatTimestamp(row.start).toLowerCase().includes(searchText)
        );
      })
      .sort((a, b) => {
        const av = sortValue(a, sortKey);
        const bv = sortValue(b, sortKey);
        if (av < bv) return sortDir === "asc" ? -1 : 1;
        if (av > bv) return sortDir === "asc" ? 1 : -1;
        return 0;
      });
  }, [filter, events, search, sortDir, sortKey]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageData = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  function handleSort(key: SortKey) {
    if (sortKey === key)
      setSortDir((value) => (value === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir("desc");
    }
    setPage(0);
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.55 }}
      className={cn(
        "mb-4 rounded-2xl p-4 sm:p-5",
        isDarkMode
          ? "border border-white/10 bg-slate-900/80 shadow-sm shadow-black/20"
          : "border border-slate-200 bg-white/90 shadow-sm",
      )}
    >
      <div className="mb-5 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-accent-blue/20 bg-accent-blue/10">
            <Table2 className="h-5 w-5 text-accent-blue" />
          </div>
          <div>
            <h2
              className={cn(
                "text-base font-semibold",
                isDarkMode ? "text-white" : "text-slate-900",
              )}
            >
              Event Log
              <InfoButton term="event" label="an event" />
            </h2>
            <p
              className={cn(
                "text-xs",
                isDarkMode ? "text-gray-500" : "text-slate-500",
              )}
            >
              {filtered.length} of {events.length} events
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search
              className={cn(
                "absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2",
                isDarkMode ? "text-gray-500" : "text-slate-400",
              )}
            />
            <input
              type="text"
              placeholder="Search..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(0);
              }}
              className={cn(
                "w-44 rounded-lg border py-1.5 pl-8 pr-3 text-sm outline-none",
                isDarkMode
                  ? "border-white/10 bg-slate-900/60 text-white placeholder:text-gray-600 focus:border-accent-blue/50"
                  : "border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:border-accent-blue/50",
              )}
            />
          </div>

          <select
            aria-label="Filter by intensity"
            value={filter}
            onChange={(event) => {
              setFilter(event.target.value as typeof filter);
              setPage(0);
            }}
            className={cn(
              "rounded-lg border px-3 py-1.5 text-sm outline-none",
              isDarkMode
                ? "border-white/10 bg-slate-900/60 text-white focus:border-accent-blue/50"
                : "border-slate-200 bg-slate-50 text-slate-800 focus:border-accent-blue/50",
            )}
          >
            <option value="ALL">All Events</option>
            <option value="WEAK">PEIS I–III</option>
            <option value="MODERATE">PEIS IV–V</option>
            <option value="STRONG">PEIS VI+</option>
          </select>

          <button
            type="button"
            onClick={() => exportCSV(filtered)}
            className="flex items-center gap-1.5 rounded-lg border border-accent-green/30 bg-accent-green/10 px-3 py-1.5 text-sm text-accent-green transition-colors hover:bg-accent-green/20"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>
          <button
            type="button"
            onClick={() => void exportExcel(filtered)}
            className="flex items-center gap-1.5 rounded-lg border border-accent-blue/30 bg-accent-blue/10 px-3 py-1.5 text-sm text-accent-blue transition-colors hover:bg-accent-blue/20"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Excel
          </button>
        </div>
      </div>

      {pageData.length === 0 && (
        <div className="flex flex-col items-center gap-2 py-8 text-center sm:hidden">
          <Bantay pose="calm" className="h-16 w-16" />
          <p className={isDarkMode ? "text-gray-400" : "text-slate-500"}>
            {events.length ? "No events found" : "All quiet. Bantay keeps watch."}
          </p>
        </div>
      )}

      {/* Phones: one card per event. */}
      <ul className="space-y-3 sm:hidden">
        {pageData.map((row, index) => (
          <li
            key={row.id}
            className={cn(
              "grid grid-cols-2 gap-x-3 gap-y-2 rounded-xl border p-3",
              isDarkMode ? "border-white/10" : "border-slate-200",
              index === 0 && (isDarkMode ? "bg-accent-blue/5" : "bg-sky-50"),
            )}
          >
            <div className="col-span-2 flex items-center justify-between gap-2">
              <span className={cn("text-sm font-semibold", isDarkMode ? "text-white" : "text-slate-900")}>
                {formatTimestamp(row.start)}
              </span>
              <span
                title={row.peis.name}
                className={cn(
                  "inline-flex whitespace-nowrap rounded border px-2 py-0.5 font-mono text-xs font-bold",
                  getStatusBg(row.peis.tone),
                )}
              >
                PEIS {row.peis.roman}
              </span>
            </div>
            {(
              [
                ["PGA (gal)", row.pga.toFixed(2)],
                ["Duration", `${row.durationS.toFixed(1)} s`],
                ["Total (m/s²)", row.magnitude.toFixed(4)],
                ["X / Y / Z (m/s²)", `${row.x.toFixed(2)} / ${row.y.toFixed(2)} / ${row.z.toFixed(2)}`],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</p>
                <p className={cn("truncate font-mono text-sm", isDarkMode ? "text-gray-200" : "text-slate-700")}>
                  {value}
                </p>
              </div>
            ))}
          </li>
        ))}
      </ul>

      <div
        className={cn(
          "hidden overflow-x-auto rounded-xl border sm:block",
          isDarkMode ? "border-white/5" : "border-slate-200",
        )}
      >
        <table className="w-full min-w-[880px] text-sm">
          <thead>
            <tr className={isDarkMode ? "bg-slate-900/50" : "bg-slate-50/80"}>
              {[
                ["start", "STARTED", ""],
                ["peis", "INTENSITY", "PHIVOLCS Earthquake Intensity Scale, estimated from PGA"],
                ["pga", "PGA (GAL)", "Peak ground acceleration, 0.1–25 Hz, gravity removed"],
                ["durationS", "DURATION", ""],
                ["magnitude", "TOTAL (M/S²)", "Peak total acceleration incl. gravity (the apps' magnitude)"],
                ["x", "X (M/S²)", ""],
                ["y", "Y (M/S²)", ""],
                ["z", "Z (M/S²)", ""],
              ].map(([key, label, title]) => (
                <th
                  key={key}
                  title={title || undefined}
                  onClick={() => handleSort(key as SortKey)}
                  className={cn(
                    "cursor-pointer select-none px-4 py-3 text-left text-[13px] font-medium uppercase tracking-wider transition-colors",
                    isDarkMode
                      ? "text-gray-400 hover:text-white"
                      : "text-slate-500 hover:text-slate-800",
                  )}
                >
                  <div className="flex items-center gap-1">
                    {label}
                    {sortKey === key ? (
                      sortDir === "asc" ? (
                        <ChevronUp className="h-3 w-3 text-accent-blue" />
                      ) : (
                        <ChevronDown className="h-3 w-3 text-accent-blue" />
                      )
                    ) : (
                      <ChevronUp
                        className={cn(
                          "h-3 w-3",
                          isDarkMode ? "text-gray-600" : "text-slate-300",
                        )}
                      />
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageData.length === 0 ? (
              <tr>
                <td
                  colSpan={8}
                  className={cn(
                    "px-4 py-12 text-center",
                    isDarkMode ? "text-gray-600" : "text-slate-500",
                  )}
                >
                  <div className="flex flex-col items-center gap-2">
                    <Bantay pose="calm" className="h-16 w-16" />
                    {events.length ? "No events found" : "All quiet. Bantay keeps watch."}
                  </div>
                </td>
              </tr>
            ) : (
              pageData.map((row, index) => (
                <tr
                  key={row.id}
                  className={cn(
                    "border-t transition-colors",
                    isDarkMode
                      ? "border-white/5 hover:bg-slate-900/40"
                      : "border-slate-200 hover:bg-slate-50",
                    index === 0 &&
                      (isDarkMode ? "bg-accent-blue/5" : "bg-sky-50"),
                  )}
                >
                  <td
                    className={cn(
                      "whitespace-nowrap px-4 py-3 font-mono text-xs",
                      isDarkMode ? "text-gray-400" : "text-slate-500",
                    )}
                  >
                    {formatTimestamp(row.start)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      title={row.peis.name}
                      className={cn(
                        "inline-flex whitespace-nowrap rounded border px-2 py-0.5 font-mono text-xs font-bold",
                        getStatusBg(row.peis.tone),
                      )}
                    >
                      PEIS {row.peis.roman}
                    </span>
                  </td>
                  <td
                    className={cn(
                      "px-4 py-3 font-mono font-bold tabular-nums",
                      isDarkMode ? "text-white" : "text-slate-900",
                    )}
                  >
                    {row.pga.toFixed(2)}
                  </td>
                  <td
                    className={cn(
                      "whitespace-nowrap px-4 py-3 font-mono text-xs tabular-nums",
                      isDarkMode ? "text-gray-300" : "text-slate-600",
                    )}
                  >
                    {row.durationS.toFixed(1)} s
                  </td>
                  <td
                    className={cn(
                      "px-4 py-3 font-mono text-xs tabular-nums",
                      isDarkMode ? "text-gray-300" : "text-slate-600",
                    )}
                  >
                    {row.magnitude.toFixed(4)}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs tabular-nums text-blue-400">
                    {row.x.toFixed(4)}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs tabular-nums text-green-400">
                    {row.y.toFixed(4)}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs tabular-nums text-yellow-400">
                    {row.z.toFixed(4)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {filtered.length > PAGE_SIZE && (
        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="text-xs text-gray-500">
            Page {page + 1} of {totalPages} - {filtered.length} events
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPage((value) => Math.max(0, value - 1))}
              disabled={page === 0}
              className="rounded-lg border border-white/10 p-1.5 text-gray-400 transition-colors hover:border-accent-blue/50 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
              aria-label="Previous page"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                setPage((value) => Math.min(totalPages - 1, value + 1))
              }
              disabled={page >= totalPages - 1}
              className="rounded-lg border border-white/10 p-1.5 text-gray-400 transition-colors hover:border-accent-blue/50 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
              aria-label="Next page"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </motion.section>
  );
}
