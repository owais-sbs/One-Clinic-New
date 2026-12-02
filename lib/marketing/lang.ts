/** Shared (server + client safe) language primitives for the marketing site. */

export type Lang = "en" | "ar";

/** A piece of bilingual copy. */
export type L = { en: string; ar: string };

export const LANG_COOKIE = "oc_lang";

export const LANG_META: Record<Lang, { label: string; nativeLabel: string; dir: "ltr" | "rtl" }> = {
  en: { label: "English", nativeLabel: "English", dir: "ltr" },
  ar: { label: "Arabic", nativeLabel: "العربية", dir: "rtl" },
};

export function isLang(value: unknown): value is Lang {
  return value === "en" || value === "ar";
}

/** Tiny helper to author bilingual strings concisely. */
export const l = (en: string, ar: string): L => ({ en, ar });
