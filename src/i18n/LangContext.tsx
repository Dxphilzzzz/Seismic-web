"use client";

/*
 * Language (English / Bisaya / Filipino) for the texts residents read: the
 * "Right now" card, the alarm, the Help & terms window. Panel names stay English
 * (as on the node). Saved per browser.
 */
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { translate, type Lang } from "@/i18n";

const KEY = "seismic-lang";

interface LangValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: string) => string;
}

const LangCtx = createContext<LangValue>({ lang: "en", setLang: () => {}, t: (k) => translate("en", k) });

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    const saved = window.localStorage.getItem(KEY);
    if (saved === "ceb" || saved === "fil") setLangState(saved);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      window.localStorage.setItem(KEY, next);
    } catch {}
  }, []);

  const t = useCallback((key: string) => translate(lang, key), [lang]);
  return <LangCtx.Provider value={{ lang, setLang, t }}>{children}</LangCtx.Provider>;
}

export const useLang = () => useContext(LangCtx);
