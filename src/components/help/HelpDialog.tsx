"use client";

/*
 * "Help & terms" window: a port of the node's GlossaryView. A click on any
 * [data-info] element opens the term. Plain text first (the chosen language),
 * the PEIS I–X table where it applies, then a folded "For technical readers"
 * part (English). Chips lead to the other terms that have an (i) on the page.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { useLang } from "@/i18n/LangContext";
import { ORDER, felt, hasTerm, term } from "@/i18n";
import { peisInfo } from "@/utils/intensity";
import { Bantay, type BantayPose } from "./Bantay";

/** Row colours of the PEIS table (finer than the dashboard's 3 tones). */
const ROW_TONE = (level: number) =>
  level <= 3 ? "#84cc16" : level === 4 ? "#eab308" : level <= 6 ? "#f97316" : "#ef4444";

export function HelpDialog() {
  const { lang, t } = useLang();
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [key, setKey] = useState("guide");
  const [chips, setChips] = useState<string[]>([]);
  const [open, setOpen] = useState(false);

  const show = useCallback((next: string) => {
    const k = hasTerm(next) ? next : "guide";
    setKey(k);
    const onPage = new Set(
      [...document.querySelectorAll<HTMLElement>("[data-info]")].map((el) => el.dataset.info ?? ""),
    );
    onPage.add("guide").add("gal");
    setChips(ORDER.filter((c) => c !== k && onPage.has(c)));
    const dlg = ref.current;
    if (dlg && !dlg.open) dlg.showModal();
    setOpen(true);
    dlg?.scrollTo?.(0, 0);
  }, []);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const trigger = (event.target as HTMLElement | null)?.closest<HTMLElement>("[data-info]");
      if (!trigger) return;
      event.preventDefault();
      if (!ref.current?.open) opener.current = trigger;
      show(trigger.dataset.info ?? "guide");
    };
    document.addEventListener("click", onClick);
    const close = () => ref.current?.open && ref.current.close();
    window.addEventListener("seismic:close-help", close);
    return () => {
      document.removeEventListener("click", onClick);
      window.removeEventListener("seismic:close-help", close);
    };
  }, [show]);

  const entry = term(key, lang);
  const figure = entry.figure && entry.steps?.length ? (entry.figure as BantayPose) : null;
  const feltLines = felt(lang);

  return (
    <dialog
      ref={ref}
      aria-labelledby="help-title"
      onClose={() => {
        setOpen(false);
        opener.current?.focus?.();
        opener.current = null;
      }}
      onClick={(event) => {
        if (event.target === ref.current) ref.current?.close(); // backdrop
      }}
      className="m-auto max-h-[90vh] w-[min(40rem,calc(100vw-1.5rem))] overflow-y-auto rounded-[1.375rem] border border-[#ece6f7] bg-white p-0 text-[#2b2d42] shadow-2xl backdrop:bg-[#2b2d42]/50"
    >
      {open && (
        <div className="space-y-4 p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <Bantay pose="help" className="h-14 w-14" />
            <div className="min-w-0 flex-1">
              <h2 id="help-title" className="text-xl font-bold leading-tight">
                {entry.title}
              </h2>
              <p className="mt-1 text-base leading-relaxed text-[#3f4260]">{entry.short}</p>
            </div>
            <button
              type="button"
              onClick={() => ref.current?.close()}
              aria-label="Close"
              className="rounded-full p-1.5 text-[#646880] hover:bg-[#efebff] hover:text-[#2b2d42]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="space-y-2 text-[0.95rem] leading-relaxed">
            {entry.body.map((text) => (
              <p key={text}>{text}</p>
            ))}
          </div>

          {entry.example && (
            <p className="rounded-lg border-l-[3px] border-[#6d5ae6] bg-[#efebff] px-3 py-2 text-sm">
              <b>{t("g.example")}</b>
              {entry.example}
            </p>
          )}

          {figure && (
            <div className="flex items-center gap-4 rounded-xl border border-[#ece6f7] bg-[#f5f2fb] p-3">
              <Bantay pose={figure} className="h-24 w-32" />
              <ol className="space-y-1.5 text-sm">
                {entry.steps!.map(([word, text], i) => (
                  <li key={word} className="flex gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#6d5ae6] text-xs font-bold text-white">
                      {i + 1}
                    </span>
                    <span>
                      <b>{word}</b> {text}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {entry.scale && (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#ece6f7] text-left text-xs uppercase tracking-wide text-[#646880]">
                    <th className="py-2 pr-2">PEIS</th>
                    <th className="py-2 pr-2">{t("g.name")}</th>
                    <th className="py-2">{t("g.felt")}</th>
                  </tr>
                </thead>
                <tbody>
                  {feltLines.map((text, i) => {
                    const info = peisInfo(i + 1);
                    return (
                      <tr key={info.level} className="border-b border-[#f1ecf9] align-top">
                        <td
                          className="py-2 pl-2 pr-2 font-mono font-bold"
                          style={{ borderLeft: `4px solid ${ROW_TONE(info.level)}`, color: ROW_TONE(info.level) }}
                        >
                          {info.roman}
                        </td>
                        <td className="min-w-[6.5rem] py-2 pr-2 font-semibold">{info.name}</td>
                        <td className="py-2 text-[#3f4260]">{text}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p className="mt-2 text-xs text-[#646880]">{t("g.note")}</p>
            </div>
          )}

          {entry.tech && entry.tech.length > 0 && (
            <details key={key} className="rounded-lg border border-[#ece6f7] bg-[#faf8fe] px-3 py-2 text-sm">
              <summary className="cursor-pointer font-semibold text-[#4a4e69]">{t("g.tech")}</summary>
              <div className="mt-2 space-y-2 text-[#3f4260]">
                {entry.tech.map((text) => (
                  <p key={text}>{text}</p>
                ))}
              </div>
            </details>
          )}

          {chips.length > 0 && (
            <div className="border-t border-[#ece6f7] pt-3">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#646880]">{t("g.more")}</p>
              <div className="flex flex-wrap gap-1.5">
                {chips.map((c) => (
                  <button
                    key={c}
                    type="button"
                    data-info={c}
                    className="rounded-full border border-[#ece6f7] bg-[#f5f2fb] px-3 py-1 text-sm text-[#3f4260] hover:border-[#d4ccff] hover:bg-[#efebff]"
                  >
                    {term(c, lang).title}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}
