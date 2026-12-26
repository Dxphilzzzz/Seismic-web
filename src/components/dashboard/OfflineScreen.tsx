"use client";

/*
 * What people see when the page is not live. It names the broken part (this
 * device's internet, the server, or the sensor) in plain words, says that the
 * page cannot warn them now, and goes away by itself when readings come back.
 *
 *   <OfflineScreen>  public page: replaces the dashboard
 *   <OfflineBanner>  admin page, and "See past records": a bar above the dashboard
 */
import { Check, Cloud, History, HelpCircle, RadioTower, RefreshCw, Smartphone, WifiOff, X } from "lucide-react";
import type { LiveProblem } from "@/hooks/useLiveStatus";
import { useLang } from "@/i18n/LangContext";
import { Bantay } from "@/components/help/Bantay";
import { cn, formatTimestamp } from "@/utils";

type Part = "ok" | "bad" | "unknown";

/** Your device → server → sensor: nothing behind the broken part can be checked. */
const PARTS: Record<LiveProblem, [Part, Part, Part]> = {
  internet: ["bad", "unknown", "unknown"],
  service: ["ok", "bad", "unknown"],
  sensor: ["ok", "ok", "bad"],
};

interface Props {
  problem: LiveProblem;
  lastReading: Date | null;
  checking: boolean;
  onRetry: () => void;
  isDarkMode: boolean;
}

function LastReading({ lastReading }: { lastReading: Date | null }) {
  const { t } = useLang();
  return <>{lastReading ? `${t("offline.last")}: ${formatTimestamp(lastReading.getTime())}` : t("offline.never")}</>;
}

export function OfflineScreen({
  problem,
  lastReading,
  checking,
  onRetry,
  isDarkMode,
  onShowPast,
}: Props & { onShowPast?: () => void }) {
  const { t } = useLang();
  const parts = [
    { icon: Smartphone, label: t("offline.part.device"), state: PARTS[problem][0] },
    { icon: Cloud, label: t("offline.part.server"), state: PARTS[problem][1] },
    { icon: RadioTower, label: t("offline.part.sensor"), state: PARTS[problem][2] },
  ];

  return (
    <section
      role="status"
      aria-labelledby="offline-title"
      data-offline={problem}
      className={cn(
        "mx-auto flex max-w-xl flex-col items-center gap-4 rounded-[1.375rem] border p-5 text-center shadow-sm sm:p-8",
        isDarkMode ? "border-white/10 bg-slate-900/80 text-slate-100" : "border-[#ece6f7] bg-white text-[#2b2d42]",
      )}
    >
      <Bantay pose="wait" className="h-28 w-28" />
      <h2 id="offline-title" className="text-2xl font-extrabold leading-tight sm:text-3xl">
        {t(`offline.${problem}.title`)}
      </h2>
      <p className="text-[1.0625rem] leading-relaxed">{t(`offline.${problem}.text`)}</p>

      <ul className="grid w-full grid-cols-3 gap-2">
        {parts.map(({ icon: Icon, label, state }) => {
          const Mark = state === "ok" ? Check : state === "bad" ? X : HelpCircle;
          return (
            <li
              key={label}
              className={cn(
                "flex flex-col items-center gap-1 rounded-xl border px-1 py-3 text-sm",
                state === "ok" && (isDarkMode ? "border-emerald-500/40 bg-emerald-500/10" : "border-emerald-500/40 bg-emerald-50"),
                state === "bad" && (isDarkMode ? "border-red-500/50 bg-red-500/10" : "border-red-500/50 bg-red-50"),
                state === "unknown" && (isDarkMode ? "border-white/10 bg-slate-800/60" : "border-slate-200 bg-slate-50"),
              )}
            >
              <Icon className="h-6 w-6" aria-hidden="true" />
              <span className="font-semibold leading-tight">{label}</span>
              <span
                className={cn(
                  "flex items-center gap-1 text-xs font-bold",
                  state === "ok" && (isDarkMode ? "text-emerald-400" : "text-emerald-700"),
                  state === "bad" && (isDarkMode ? "text-red-400" : "text-red-700"),
                  state === "unknown" && (isDarkMode ? "text-slate-400" : "text-slate-600"),
                )}
              >
                <Mark className="h-3.5 w-3.5" aria-hidden="true" />
                {t(`offline.state.${state}`)}
              </span>
            </li>
          );
        })}
      </ul>

      <p className="w-full rounded-xl border border-[#f59e0b] bg-[#fef3c7] px-4 py-3 text-[0.95rem] font-semibold leading-snug text-[#3b2600]">
        {t("offline.safety")}
      </p>

      {problem === "internet" && (
        <p className="text-sm leading-relaxed">
          {t("offline.local")}{" "}
          <a href="http://10.0.0.1/" className={cn("font-bold underline", isDarkMode ? "text-sky-300" : "text-[#5b48d6]")}>
            http://10.0.0.1
          </a>
        </p>
      )}

      <div className="flex w-full flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={onRetry}
          disabled={checking}
          className="inline-flex min-h-[3rem] flex-1 items-center justify-center gap-2 rounded-xl bg-[#6d5ae6] px-4 font-bold text-white disabled:opacity-70"
        >
          <RefreshCw className={cn("h-4 w-4", checking && "motion-safe:animate-spin")} aria-hidden="true" />
          {t(checking ? "offline.checking" : "offline.again")}
        </button>
        {onShowPast && (
          <button
            type="button"
            onClick={onShowPast}
            className={cn(
              "inline-flex min-h-[3rem] flex-1 items-center justify-center gap-2 rounded-xl border px-4 font-bold",
              isDarkMode ? "border-white/20 text-slate-100" : "border-[#6d5ae6]/40 text-[#5b48d6]",
            )}
          >
            <History className="h-4 w-4" aria-hidden="true" />
            {t("offline.past")}
          </button>
        )}
      </div>

      <p className={cn("text-sm", isDarkMode ? "text-slate-400" : "text-[#646880]")}>
        <LastReading lastReading={lastReading} />
        <br />
        {t("offline.retry")}
      </p>
    </section>
  );
}

export function OfflineBanner({ problem, lastReading, checking, onRetry, isDarkMode, onBack }: Props & { onBack?: () => void }) {
  const { t } = useLang();
  const button = "inline-flex min-h-[2.5rem] items-center gap-2 rounded-lg border border-current px-3 text-sm font-bold disabled:opacity-60";
  return (
    <section
      role="status"
      data-offline={problem}
      className={cn(
        "flex flex-wrap items-center gap-3 rounded-[1.375rem] border-2 p-4",
        isDarkMode ? "border-red-500/40 bg-red-500/10 text-red-200" : "border-red-300 bg-red-50 text-red-900",
      )}
    >
      <WifiOff className="h-6 w-6 shrink-0" aria-hidden="true" />
      <div className="min-w-[14rem] flex-1">
        <p className="font-extrabold">{t(`offline.${problem}.title`)}</p>
        <p className="text-sm leading-snug">
          {t(`offline.${problem}.text`)} {t("offline.old")} <LastReading lastReading={lastReading} />
        </p>
      </div>
      <button type="button" onClick={onRetry} disabled={checking} className={button}>
        <RefreshCw className={cn("h-4 w-4", checking && "motion-safe:animate-spin")} aria-hidden="true" />
        {t(checking ? "offline.checking" : "offline.again")}
      </button>
      {onBack && (
        <button type="button" onClick={onBack} className={button}>
          {t("offline.back")}
        </button>
      )}
    </section>
  );
}
