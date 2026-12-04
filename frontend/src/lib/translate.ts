import { EN } from "./en";

export type Lang = "ar" | "en";
export type Vars = (string | number)[] | Record<string, string | number>;
export const LANGS: Lang[] = ["ar", "en"];
export const LANG_COOKIE = "joryta_lang";

/**
 * Arabic is the source language: the Arabic sentence IS the key.
 *  - ar → returned as is (placeholders filled)
 *  - en → looked up in lib/en.ts, falls back to the Arabic if a translation is missing
 * Placeholders: {0} {1} … (positional) or {name}. Plural: in en.ts write "{0} item¦{0} items" (whole sentence on each side).
 */
export function translate(lang: Lang, key: string, vars?: Vars): string {
  let s = lang === "en" ? (EN[key] ?? key) : key;
  if (s.includes("¦") && lang === "en" && vars) {
    const n = Array.isArray(vars) ? vars[0] : Object.values(vars)[0];
    const parts = s.split("¦");
    s = Number(n) === 1 ? parts[0] : parts[parts.length - 1];
  }
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (k in (vars as object) ? String((vars as Record<string, string | number>)[k]) : m));
  return s;
}

/** For non-React code (axios error helper…): the language currently on screen. Kept in sync by I18nProvider. */
let current: Lang = "ar";
export const setCurrentLang = (l: Lang) => { current = l; };
export const tNow = (key: string, vars?: Vars) => translate(current, key, vars);

export const isLang = (v: unknown): v is Lang => v === "ar" || v === "en";
export const dirOf = (l: Lang) => (l === "ar" ? "rtl" : "ltr");
export const dateLocale = (l: Lang) => (l === "ar" ? "ar-SA-u-ca-gregory-nu-latn" : "en-GB");
