import type { L, Lang } from "./types";

/** Build trilingual text. */
export const tl = (en: string, fr: string, ar: string): L => ({ en, fr, ar });

/** Build trilingual text from a per-language function (for templates). */
export const make = (f: (lang: Lang) => string): L => ({
  en: f("en"),
  fr: f("fr"),
  ar: f("ar"),
});

/** Resolve trilingual text to one language (falls back to English). */
export function tx(value: L | undefined, lang: string): string {
  if (!value) return "";
  return (value as Record<string, string>)[lang] ?? value.en;
}

/** Minutes after midnight → "21:40". */
export function clock(minutes: number): string {
  const m = ((minutes % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${String(h).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}
