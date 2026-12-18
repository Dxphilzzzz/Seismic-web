"use client";

/*
 * "Right now" card: the plain-language summary at the top, a port of the
 * node's StatusHeroView. Texts follow the chosen language (i18n).
 *
 * The advice follows the SUSTAINED level (the 2 newest readings, the same rule
 * as the alarm), so one knock never shows "Drop, cover"; the level on the right
 * is the newest reading. No Bantay in a warning (PEIS IV+): solid amber or red
 * with a warning icon instead.
 */
import { AlertTriangle } from "lucide-react";
import type { SeismicHistoryEntry } from "@/types";
import { useLang } from "@/i18n/LangContext";
import { ALERT_LEVEL, NOTICE_LEVEL, sustained } from "@/utils/intensity";
import { cn } from "@/utils";
import { Bantay } from "@/components/help/Bantay";
import { InfoButton } from "@/components/help/InfoButton";

type Mood = "loading" | "offline" | "nopga" | "calm" | "light" | "alert" | "danger";

const STYLE: Record<Mood, string> = {
  loading: "border-slate-300 bg-slate-100/80",
  offline: "border-slate-300 bg-slate-100/80",
  nopga: "border-slate-300 bg-slate-100/80",
  calm: "border-[#22c55e]/60 bg-[#e9f9ee]",
  light: "border-[#22c55e]/50 border-l-8 border-l-[#f59e0b] bg-[#f3fbe9]",
  alert: "border-[#f59e0b] bg-[#fef3c7]",
  danger: "border-[#b91c1c] bg-[#ef4444] text-white",
};

const LEVEL_COLOR: Record<Mood, string> = {
  loading: "#646880",
  offline: "#646880",
  nopga: "#646880",
  calm: "#16a34a",
  light: "#65a30d",
  alert: "#b45309",
  danger: "#ffffff",
};

interface Props {
  liveData: SeismicHistoryEntry | null;
  history: SeismicHistoryEntry[];
  isConnected: boolean;
  isLoading: boolean;
  isDarkMode?: boolean;
}

export function StatusHero({ liveData, history, isConnected, isLoading, isDarkMode }: Props) {
  const { t } = useLang();
  const level = sustained(history).level;
  let mood: Mood;
  if (isLoading && !liveData) mood = "loading";
  else if (!isConnected) mood = "offline";
  // Web only: Firebase readings carry no PGA until the node's send_pga_events is on.
  else if (!history.some((r) => r.pga != null)) mood = "nopga";
  else if (level >= 6) mood = "danger";
  else if (level >= ALERT_LEVEL) mood = "alert";
  else if (level >= NOTICE_LEVEL) mood = "light";
  else mood = "calm";

  const peis = isConnected ? liveData?.peis : null;
  const warning = mood === "alert" || mood === "danger";
  const pose = mood === "light" ? "light" : mood === "calm" ? "calm" : "wait";
  const ink = mood === "danger" ? "text-white" : mood === "alert" ? "text-[#3b2600]" : "text-[#2b2d42]";
  const sub = mood === "danger" ? "text-white" : mood === "alert" ? "text-[#6b4a00]" : "text-[#4a4e69]";

  return (
    <section
      aria-live="polite"
      aria-labelledby="hero-title"
      data-mood={mood}
      className={cn(
        "rounded-[1.375rem] border-2 p-4 shadow-sm sm:p-5",
        STYLE[mood],
      )}
    >
      <div className="flex items-start gap-4">
        {warning ? (
          <span
            className={cn(
              "flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl",
              mood === "danger" ? "bg-white text-[#ef4444]" : "bg-[#f59e0b] text-white",
            )}
          >
            <AlertTriangle className="h-8 w-8" aria-hidden="true" />
          </span>
        ) : (
          <Bantay pose={pose} className="h-20 w-20" />
        )}
        <div className="min-w-0 flex-1">
          <p className={cn("flex items-center text-xs font-bold uppercase tracking-[0.12em]", sub)}>
            {t("hero.kicker")}
            <InfoButton term="alarm" label="the earthquake alarm" className={mood === "danger" ? "text-white" : undefined} />
          </p>
          <h2 id="hero-title" className={cn("mt-0.5 text-xl font-extrabold leading-tight sm:text-2xl", ink)}>
            {t(`hero.${mood}.title`)}
          </h2>
          <p className={cn("mt-1 text-[0.95rem] leading-snug", ink, warning && "font-bold")}>
            {t(`hero.${mood}.text`)}
          </p>
        </div>
      </div>
      <div
        className={cn(
          "mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-t pt-3",
          mood === "danger" ? "border-white/40" : "border-black/10",
        )}
      >
        <span className="font-mono text-2xl font-bold" style={{ color: LEVEL_COLOR[mood] }}>
          {peis ? `PEIS ${peis.roman}` : "—"}
        </span>
        <span className={cn("text-sm", sub)}>
          {peis && liveData?.pga != null ? `${peis.name} · ${liveData.pga.toFixed(2)} gal` : t("hero.noReading")}
        </span>
      </div>
    </section>
  );
}
