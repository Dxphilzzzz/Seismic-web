export type Lang = "en" | "ceb" | "fil";

export const LANGS: { id: Lang; label: string }[] = [
  { id: "en", label: "English" },
  { id: "ceb", label: "Bisaya" },
  { id: "fil", label: "Filipino" },
];

/** One Help & terms entry (same shape as the node's utils/glossary.js). */
export interface GlossaryTerm {
  title: string;
  short: string;
  body: string[];
  example?: string;
  tech?: string[];
  scale?: boolean;
  /** A Bantay pose shown with `steps` (the alarm's DROP / COVER / HOLD ON). */
  figure?: string;
  steps?: [string, string][];
}
