"use client";
import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { LANG_COOKIE, dateLocale, dirOf, setCurrentLang, translate, type Lang, type Vars } from "./translate";

interface I18n {
  lang: Lang;
  dir: "rtl" | "ltr";
  setLang: (l: Lang) => void;
  /** t("نص عربي") → text in the current language. */
  t: (key: string, vars?: Vars) => string;
  /** Gregorian date with Latin digits, in the current language. */
  date: (d: string | number | Date, opts?: Intl.DateTimeFormatOptions) => string;
  dateTime: (d: string | number | Date) => string;
  /** Content from the database: use the English field when it exists, else the dictionary, else the Arabic. */
  tx: (ar: string | null | undefined, en?: string | null) => string;
}

const fallback: I18n = {
  lang: "ar", dir: "rtl", setLang: () => {},
  t: (k, v) => translate("ar", k, v),
  date: (d) => new Date(d).toLocaleDateString(dateLocale("ar")),
  dateTime: (d) => new Date(d).toLocaleString(dateLocale("ar")),
  tx: (ar) => ar ?? "",
};
const Ctx = createContext<I18n>(fallback);
export const useI18n = () => useContext(Ctx);

export function I18nProvider({ initial, children }: { initial: Lang; children: ReactNode }) {
  const [lang, setL] = useState<Lang>(initial);
  setCurrentLang(lang);
  const router = useRouter();

  const setLang = useCallback((l: Lang) => {
    document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = l;
    document.documentElement.dir = dirOf(l);
    setL(l);
    router.refresh();   // re-render server components (footer, metadata…) in the new language
  }, [router]);

  const value = useMemo<I18n>(() => ({
    lang, dir: dirOf(lang), setLang,
    t: (key, vars) => translate(lang, key, vars),
    date: (d, opts) => new Date(d).toLocaleDateString(dateLocale(lang), opts),
    dateTime: (d) => new Date(d).toLocaleString(dateLocale(lang)),
    tx: (ar, en) => (lang === "en" && en?.trim() ? en : ar ? translate(lang, ar) : ""),
  }), [lang, setLang]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
