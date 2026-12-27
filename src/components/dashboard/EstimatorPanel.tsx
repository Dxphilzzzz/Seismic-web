"use client";

/*
 * Admin "Expected Shaking Estimator": as the node's EstimatorView. A "what if"
 * tool: it calculates in the browser, saves nothing and never touches the alarm.
 */
import { type FormEvent, type ReactNode, useMemo, useState } from "react";
import { Gauge } from "lucide-react";
import { felt } from "@/i18n";
import { cn } from "@/utils";
import { PEIS_NAMES, ROMAN } from "@/utils/intensity";
import { accuracy, estimate, limits, source, towns, type ShakingAnswer, type Town } from "@/utils/shaking";
import { EmptyNote, Panel, muted, strong } from "./Panel";

const EMPTY = { magnitude: "", depth: "", lat: "", lon: "", town: "" };
const number = (text: string) => (text.trim() === "" ? NaN : Number(text));
const peis = (level: number) => ROMAN[level - 1];
const outOfTen = (share: number) => Math.round(share * 10);

export function EstimatorPanel({ isDarkMode = false }: { isDarkMode?: boolean }) {
  const [form, setForm] = useState(EMPTY);
  const [answer, setAnswer] = useState<{ result: ShakingAnswer; town?: Town } | null>(null);
  const provinces = useMemo(() => [...new Set(towns.map((t) => t.province))], []);

  // An old answer must not stay next to new numbers.
  const change = (key: keyof typeof EMPTY, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setAnswer(null);
  };

  function submit(event: FormEvent) {
    event.preventDefault();
    const town = towns.find((t) => String(t.id) === form.town);
    setAnswer({
      town,
      result: estimate({
        magnitude: number(form.magnitude),
        depthKm: number(form.depth),
        lat: number(form.lat),
        lon: number(form.lon),
        town,
      }),
    });
  }

  const field = cn(
    "w-full min-w-0 rounded-xl border px-3 py-2.5 text-sm font-normal outline-none focus:border-[#6d5ae6]",
    isDarkMode ? "border-white/10 bg-slate-950 text-white" : "border-slate-200 bg-slate-50 text-slate-900",
  );
  const label = cn("grid min-w-0 content-start gap-1 text-sm font-semibold", strong(isDarkMode));
  const hint = cn("text-[13px] font-normal", muted(isDarkMode));
  const text = cn("text-sm leading-relaxed", isDarkMode ? "text-slate-300" : "text-[#3f4260]");
  const numberField = (key: "magnitude" | "depth" | "lat" | "lon", name: ReactNode, note: string, step: string) => (
    <label className={label}>
      {name}
      <input
        type="number"
        inputMode="decimal"
        step={step}
        autoComplete="off"
        name={key}
        value={form[key]}
        onChange={(event) => change(key, event.target.value)}
        className={field}
      />
      <span className={hint}>{note}</span>
    </label>
  );

  const result = answer?.result;
  const { magnitude: m, depthKm: d } = limits;
  return (
    <Panel
      icon={Gauge}
      color="#8B5CF6"
      title="Expected Shaking Estimator"
      info="estimator"
      subtitle="What if an earthquake has this size and place? For planning and drills only. It does not say that an earthquake will occur."
      isDarkMode={isDarkMode}
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={submit} noValidate className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            {numberField("magnitude", "Magnitude", `${m[0].toFixed(1)} to ${m[1].toFixed(1)}`, "0.1")}
            {numberField("depth", "Depth (km)", `${d[0]} to ${d[1]} km`, "1")}
            {numberField("lat", "Latitude (°N)", "Place of the earthquake", "any")}
            {numberField("lon", "Longitude (°E)", "Place of the earthquake", "any")}
          </div>
          <label className={label}>
            Town
            <select name="town" value={form.town} onChange={(event) => change("town", event.target.value)} className={field}>
              <option value="">Select a town</option>
              {provinces.map((province) => (
                <optgroup key={province} label={province}>
                  {towns.map(
                    (t) =>
                      t.province === province && (
                        <option key={t.id} value={t.id}>
                          {t.town}
                        </option>
                      ),
                  )}
                </optgroup>
              ))}
            </select>
          </label>
          {result?.error && (
            <p role="alert" className="text-sm text-red-500">
              {result.error}
            </p>
          )}
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-[#6d5ae6] px-4 py-2 text-sm font-semibold text-white"
          >
            <Gauge className="h-4 w-4" />
            Estimate shaking
          </button>
        </form>

        <div aria-live="polite">
          {result && result.error === undefined && answer?.town ? (
            <div
              className={cn(
                "space-y-2 rounded-xl border p-4",
                isDarkMode ? "border-[#6d5ae6]/50 bg-slate-950/40" : "border-[#d4ccff] bg-[#faf8fe]",
              )}
            >
              <span
                className={cn(
                  "inline-block rounded-md border px-2 py-1 text-xs font-bold tracking-wide",
                  isDarkMode ? "border-violet-400/40 text-violet-300" : "border-[#d4ccff] bg-[#efebff] text-[#5a47d1]",
                )}
              >
                WHAT IF · ESTIMATE
              </span>
              <p className={cn("text-3xl font-extrabold", strong(isDarkMode))}>
                PEIS {peis(result.low)} to {peis(result.high)}
              </p>
              <p className={text}>
                {answer.town.town}, {answer.town.province} · {Math.round(result.surfaceKm)} km from the epicenter
              </p>
              <p className={text}>
                Middle value: PEIS {peis(result.middle)} ({PEIS_NAMES[result.middle - 1]})
              </p>
              <p className={text}>
                At PEIS {peis(result.high)}: {felt("en")[result.high - 1]}
              </p>
            </div>
          ) : (
            <EmptyNote isDarkMode={isDarkMode}>
              Type the four numbers and select a town. A PHIVOLCS earthquake bulletin gives the numbers.
            </EmptyNote>
          )}
          <p className={cn("mt-4 text-[13px] leading-relaxed", muted(isDarkMode))}>
            The range was correct for about {outOfTen(accuracy.within1)} in 10 of{" "}
            {accuracy.reports.toLocaleString("en-US")} test reports ({accuracy.years}). The model often puts strong
            shaking too low: the middle value was too low for about {outOfTen(accuracy.strongTooLow)} in 10 reports of
            PEIS V or more. Prepare for the top of the range. Do not use this to tell people that they are safe.
          </p>
          <p className={cn("mt-3 text-[13px] leading-relaxed", muted(isDarkMode))}>Trained with: {source}</p>
        </div>
      </div>
    </Panel>
  );
}
