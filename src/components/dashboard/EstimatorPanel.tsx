"use client";

/*
 * "Expected Shaking: Next 7 Days", on the public and the admin page: a port of the
 * node's EstimatorView. The model has no date input, and a test on the 2015-2025
 * list found no date pattern that tells the day, so the range is THE SAME for all
 * 7 days and the card says so. Only the history of the selected date changes.
 * Never give the days different ranges, a chance or a status colour (purple only).
 * It never touches the alarm. Texts: "next7.*", generated from the node.
 */
import { useEffect, useMemo, useState } from "react";
import { Gauge, Info } from "lucide-react";
import { felt } from "@/i18n";
import { useLang } from "@/i18n/LangContext";
import { cn } from "@/utils";
import { ROMAN } from "@/utils/intensity";
import { accuracy, home, homeEstimate, source, years, type PastQuake, type PeisRange } from "@/utils/shaking";
import { Panel, muted, strong } from "./Panel";

const DAY_MS = 86400000;
const MANILA_MS = 8 * 3600000; // no daylight saving time
const outOfTen = (share: number) => Math.round(share * 10);
const peis = (level: number) => `PEIS ${ROMAN[level - 1]}`;

/** Philippine time in every browser. A day = days since 1970. Dates stay in English. */
const text = (ms: number, options: Intl.DateTimeFormatOptions) =>
  new Date(ms).toLocaleString("en-US", { timeZone: "UTC", ...options });
const dayOf = (ms: number) => Math.floor((ms + MANILA_MS) / DAY_MS);
const dayText = (day: number, options: Intl.DateTimeFormatOptions) => text(day * DAY_MS, options);
const longDate = (ms: number) => text(ms + MANILA_MS, { year: "numeric", month: "long", day: "numeric" });
const clock = (ms: number) => text(ms + MANILA_MS, { hour: "numeric", minute: "2-digit" });
const monthDay = (day: number) => dayText(day, { month: "long", day: "numeric" });

export function EstimatorPanel({ isDarkMode = false }: { isDarkMode?: boolean }) {
  const { lang, t } = useLang();
  const { past, count, top, strongest, usual } = useMemo(homeEstimate, []);
  const [today, setToday] = useState(() => dayOf(Date.now()));
  const [offset, setOffset] = useState(0);

  // A page left open passes midnight.
  useEffect(() => {
    const timer = setInterval(() => setToday(dayOf(Date.now())), 60000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => setOffset(0), [today]);

  const tr = (key: string, values: Record<string, string | number> = {}) =>
    t(`next7.${key}`).replace(/\{(\w+)\}/g, (_, k: string) => String(values[k]));
  const range = (a: PeisRange) => tr("range", { low: ROMAN[a.low - 1], high: ROMAN[a.high - 1] });

  const day = today + offset;
  const date = monthDay(day);
  const same = past.filter((q) => monthDay(dayOf(q.time)) === date);

  const body = cn("text-sm leading-relaxed", isDarkMode ? "text-slate-300" : "text-[#3f4260]");
  const note = cn("text-[13px] leading-relaxed", muted(isDarkMode));
  const box = isDarkMode ? "border-[#6d5ae6]/50 bg-slate-950/40" : "border-[#d4ccff] bg-[#faf8fe]";
  const accent = isDarkMode ? "text-violet-300" : "text-[#5a47d1]";

  const list = (quakes: PastQuake[]) => (
    <ul className="mt-3 grid gap-2">
      {quakes.map((q) => (
        <li
          key={q.time}
          className={cn(
            "grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-x-4 gap-y-2 rounded-xl border border-l-[5px] p-3 sm:grid-cols-[5rem_minmax(0,1fr)_auto]",
            box,
            "border-l-[#6d5ae6]",
          )}
        >
          <span className="grid justify-items-center rounded-xl bg-[#5a47d1] py-2 text-2xl font-extrabold leading-tight text-white">
            <small className="text-[13px] font-normal">{tr("mag")}</small>
            {q.magnitude.toFixed(1)}
          </span>
          <span className={cn("grid", body)}>
            <strong className={cn("text-[17px]", strong(isDarkMode))}>{longDate(q.time)}</strong>
            <span>{clock(q.time)}</span>
            <span>{tr("where", { km: Math.round(q.surfaceKm), depth: Math.round(q.depthKm) })}</span>
          </span>
          <span className={cn("col-start-2 grid sm:col-start-3 sm:text-right", body)}>
            <small className={cn("text-[13px]", muted(isDarkMode))}>{tr("estimate")}</small>
            <strong className={cn("text-[17px]", accent)}>{q.estimate ? range(q.estimate) : tr("outside")}</strong>
            {q.report !== null && <span>{tr("reported", { peis: peis(q.report) })}</span>}
          </span>
        </li>
      ))}
    </ul>
  );

  return (
    <Panel
      icon={Gauge}
      color="#8B5CF6"
      title="Expected Shaking: Next 7 Days"
      info="estimator"
      subtitle={
        <>
          <strong>{tr("label", { years })}</strong> {tr("sub", { place: `${home.town}, ${home.province}` })}
        </>
      }
      isDarkMode={isDarkMode}
    >
      <div aria-live="polite" className={cn("space-y-2 rounded-xl border p-4 text-center", box)}>
        <p className={body}>
          {tr(offset === 0 ? "whenToday" : "when", {
            date: dayText(day, { weekday: "long", month: "long", day: "numeric" }),
          })}
        </p>
        <p className={cn("text-3xl font-extrabold", strong(isDarkMode))}>{range(usual.estimate)}</p>
        <p className={body}>
          {tr("feltAt", { peis: peis(usual.estimate.high), felt: felt(lang)[usual.estimate.high - 1] })}
        </p>
        <p className={body}>
          {tr("strong", {
            range: range(strongest.estimate),
            mag: strongest.magnitude.toFixed(1),
            date: longDate(strongest.time),
          })}
        </p>
      </div>

      <div role="group" aria-label="Select a day" className="mt-3 grid grid-cols-[1.4fr_repeat(6,minmax(0,1fr))] gap-1 sm:grid-cols-7 sm:gap-2">
        {Array.from({ length: 7 }, (_, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={i === offset}
            aria-label={dayText(today + i, { weekday: "long", month: "long", day: "numeric" })}
            onClick={() => setOffset(i)}
            className={cn(
              "grid min-w-0 justify-items-center rounded-xl border py-2 text-[11px] outline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#6d5ae6]",
              i === offset
                ? "border-[#5a47d1] bg-[#5a47d1] font-bold text-white"
                : cn(box, isDarkMode ? "text-slate-300" : "text-[#3f4260]"),
            )}
          >
            <span>{i === 0 ? tr("today") : dayText(today + i, { weekday: "short" })}</span>
            <strong className="text-lg leading-snug">{dayText(today + i, { day: "numeric" })}</strong>
            <span>{dayText(today + i, { month: "short" })}</span>
          </button>
        ))}
      </div>
      <p className={cn("mt-3", note)}>{tr("same")}</p>

      <div aria-live="polite" className="mt-4">
        <h3 className={cn("text-lg font-bold", accent)}>{tr(same.length ? "past" : "none", { date })}</h3>
        <p className={body}>{tr(same.length ? "pastNote" : "noneNote", { years })}</p>
        {same.length > 0 && list(same)}
        <p className={cn("mt-3", note)}>{tr("data")}</p>
      </div>

      <details className="mt-4">
        <summary
          className={cn("inline-flex min-h-10 cursor-pointer items-center gap-2 text-sm font-semibold", strong(isDarkMode))}
        >
          <Info className="h-4 w-4" aria-hidden="true" />
          {tr("from")}
        </summary>
        <p className={body}>{tr("origin", { count, years, town: home.town })}</p>
        {list(top)}
        <p className={cn("mt-4", note)}>
          {tr("accuracy", {
            n: outOfTen(accuracy.within1),
            reports: accuracy.reports.toLocaleString("en-US"),
            years: accuracy.years,
          })}{" "}
          {tr("caution", { n: outOfTen(accuracy.strongTooLow) })}
        </p>
        <p className={cn("mt-3", note)}>{tr("source", { source })}</p>
      </details>

      <p
        className={cn(
          "mt-4 rounded-xl px-4 py-3 text-sm leading-relaxed",
          isDarkMode ? "bg-[#6d5ae6]/20 text-slate-100" : "bg-[#efebff] text-[#2b2d42]",
        )}
      >
        <strong>{tr("ready")}</strong> {tr("official")}
      </p>
    </Panel>
  );
}
