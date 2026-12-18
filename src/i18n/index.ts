/*
 * Help & terms texts + translations, shared with the node's dashboard.
 * glossaryData.ts and i18nData.ts are generated from SIM/web/ui; the web's
 * own wording is in webTexts.ts and is applied here once, at load.
 */
import { DICT as RAW_DICT } from "./i18nData";
import { FELT, ORDER, TERMS as RAW_TERMS, TR as RAW_TR } from "./glossaryData";
import type { GlossaryTerm, Lang } from "./types";
import { WEB_DICT, WEB_REPLACE, WEB_TECH } from "./webTexts";

export * from "./types";

const swap = new Map(WEB_REPLACE);
const fix = <T,>(value: T): T => {
  if (typeof value === "string") return (swap.get(value) ?? value) as T;
  if (Array.isArray(value)) return value.map(fix) as T;
  if (value && typeof value === "object")
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, fix(v)])) as T;
  return value;
};

const TERMS: Record<string, GlossaryTerm> = fix(RAW_TERMS);
for (const [key, tech] of Object.entries(WEB_TECH)) if (TERMS[key]) TERMS[key] = { ...TERMS[key], tech };
const TR = fix(RAW_TR);
const DICT = fix(RAW_DICT);
for (const l of ["en", "ceb", "fil"] as const) Object.assign(DICT[l], WEB_DICT[l]);

export { ORDER };

export function term(key: string, lang: Lang = "en"): GlossaryTerm {
  const en = TERMS[key] ?? TERMS.guide;
  const local = lang === "en" ? {} : (TR[lang]?.[key] ?? {});
  return { ...en, ...local, tech: en.tech ?? [], scale: Boolean(en.scale), figure: en.figure };
}

export const hasTerm = (key: string) => key in TERMS;
export const felt = (lang: Lang = "en") => FELT[lang] ?? FELT.en;
export const translate = (lang: Lang, key: string) => DICT[lang]?.[key] ?? DICT.en[key] ?? key;
