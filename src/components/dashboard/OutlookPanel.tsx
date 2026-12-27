"use client";

/*
 * Public "Seismic Activity Outlook": as the node's OutlookView. A past pattern
 * in calm words, never a prediction: no date, no chance for today, no status
 * colours. Its numbers (src/data/outlook.json, generated) never come from the
 * live readings.
 */
import { BarChart3 } from "lucide-react";
import OUTLOOK from "@/data/outlook.json";
import { useLang } from "@/i18n/LangContext";
import { cn } from "@/utils";
import { Panel, muted, strong } from "./Panel";

const TENS = Math.round((OUTLOOK.weeks_with_quake / OUTLOOK.weeks) * 10);
const [FROM, TO] = OUTLOOK.years.split("-");
const VALUES: Record<string, string | number> = { from: FROM, to: TO, n: TENS, mag: OUTLOOK.magnitude };

export function OutlookPanel({ isDarkMode = false }: { isDarkMode?: boolean }) {
  const { t } = useLang();
  const text = cn("text-sm leading-relaxed", isDarkMode ? "text-slate-300" : "text-[#3f4260]");
  return (
    <Panel
      icon={BarChart3}
      color="#8B5CF6"
      title="Seismic Activity Outlook"
      info="outlook"
      subtitle={t("outlook.sub")}
      isDarkMode={isDarkMode}
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <p className={cn("mb-4 font-semibold leading-normal", strong(isDarkMode))}>
            {t("outlook.count").replace(/\{(\w+)\}/g, (_, key: string) => String(VALUES[key]))}
          </p>
          <div className="grid max-w-[26rem] grid-cols-10 gap-2" aria-hidden="true">
            {Array.from({ length: 10 }, (_, i) => (
              <span
                key={i}
                className={cn(
                  "aspect-square rounded-lg border",
                  i < TENS
                    ? "border-[#6d5ae6] bg-[#6d5ae6]"
                    : isDarkMode
                      ? "border-white/20 bg-slate-950/40"
                      : "border-[#d4ccff] bg-[#faf8fe]",
                )}
              />
            ))}
          </div>
          <p className={cn("mt-2 text-[13px]", muted(isDarkMode))}>{t("outlook.key")}</p>
        </div>
        <div className="space-y-3">
          <p className={text}>{t("outlook.felt")}</p>
          <p className={text}>{t("outlook.pattern")}</p>
          <p className={text}>
            <strong>{t("outlook.ready")}</strong> {t("outlook.do")}
          </p>
        </div>
      </div>
    </Panel>
  );
}
