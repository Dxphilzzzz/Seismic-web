"use client";

/* Admin "Specifications & Requirements": as the node's SpecsView. */
import { ClipboardList } from "lucide-react";
import type { NodeReport, RequirementStatus } from "@/types/node";
import { cn, formatRelativeTime } from "@/utils";
import { EmptyNote, Panel, inset, muted, strong } from "./Panel";

const STATUS: Record<RequirementStatus, { label: string; color: string }> = {
  pass: { label: "PASS", color: "#22C55E" },
  gap: { label: "GAP", color: "#EF4444" },
  pending: { label: "PENDING", color: "#F59E0B" },
  review: { label: "REVIEW", color: "#3B82F6" },
};

export function SpecsPanel({
  report,
  now,
  isDarkMode = false,
}: {
  report: NodeReport | null | false;
  now: number;
  isDarkMode?: boolean;
}) {
  const specs = report ? report.specs : null;
  const count = (status: RequirementStatus) =>
    specs?.requirements.filter((r) => r.status === status).length ?? 0;

  return (
    <Panel
      icon={ClipboardList}
      color="#3B82F6"
      title="Specifications & Requirements"
      info="specs"
      subtitle="The 11 expert requirements, measured on this node, plus key specs"
      aside={
        specs && (
          <span className={cn("font-mono text-xs", muted(isDarkMode))}>
            Measured {formatRelativeTime(specs.now, now)}
          </span>
        )
      }
      isDarkMode={isDarkMode}
    >
      {!specs ? (
        <EmptyNote isDarkMode={isDarkMode}>
          {report === null ? "Loading specifications…" : "The node does not send its specifications yet."}
        </EmptyNote>
      ) : (
        <>
          <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">
            {specs.headline.map((tile) => (
              <div key={tile.label} className={cn("min-w-0 rounded-xl border px-4 py-3", inset(isDarkMode))}>
                <p className={cn("text-xs", muted(isDarkMode))}>{tile.label}</p>
                <p className={cn("my-1 truncate font-mono text-lg font-bold", strong(isDarkMode))}>{tile.value}</p>
                <p className={cn("text-xs", muted(isDarkMode))}>{tile.sub}</p>
              </div>
            ))}
          </div>

          <p className={cn("mb-3 text-sm", muted(isDarkMode))}>
            {count("pass")} of {specs.requirements.length} met · {count("gap")} known gap(s) ·{" "}
            {count("pending")} pending · {count("review")} for expert review
          </p>

          <ol className="mb-5 space-y-2">
            {specs.requirements.map((r) => {
              const status = STATUS[r.status] ?? STATUS.review;
              return (
                <li
                  key={r.no}
                  className={cn(
                    "grid grid-cols-[1.75rem_minmax(0,1fr)_auto] items-start gap-3 rounded-lg border border-l-[3px] p-3",
                    inset(isDarkMode),
                  )}
                  style={{ borderLeftColor: status.color }}
                >
                  <span className={cn("font-mono text-sm font-bold", muted(isDarkMode))}>{r.no}</span>
                  <div className="min-w-0 text-[13px]">
                    <p className={cn("text-sm font-semibold", strong(isDarkMode))}>{r.name}</p>
                    <p className={muted(isDarkMode)}>Required: {r.required}</p>
                    <p className={muted(isDarkMode)}>
                      This node: <strong className={cn("font-semibold", strong(isDarkMode))}>{r.value}</strong>
                    </p>
                    {r.note && <p className={cn("mt-1 text-xs italic", muted(isDarkMode))}>{r.note}</p>}
                  </div>
                  <span
                    className="rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold"
                    style={{ color: status.color, borderColor: `${status.color}4d`, background: `${status.color}1a` }}
                  >
                    {status.label}
                  </span>
                </li>
              );
            })}
          </ol>

          <div className="grid gap-4 md:grid-cols-2">
            {specs.groups.map((group) => (
              <div key={group.title}>
                <h3 className={cn("mb-2 text-sm font-semibold", strong(isDarkMode))}>{group.title}</h3>
                <dl
                  className={cn(
                    "divide-y overflow-hidden rounded-lg border text-[13px]",
                    isDarkMode ? "divide-white/10 border-white/10" : "divide-slate-200 border-slate-200",
                  )}
                >
                  {group.items.map((item) => (
                    <div key={item.label} className="grid grid-cols-[minmax(7rem,40%)_minmax(0,1fr)] gap-3 px-3 py-2">
                      <dt className={muted(isDarkMode)}>{item.label}</dt>
                      <dd className={cn("break-words font-mono text-xs", strong(isDarkMode))}>{item.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>
        </>
      )}
    </Panel>
  );
}
