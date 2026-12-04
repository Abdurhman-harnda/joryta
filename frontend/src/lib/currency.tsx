"use client";
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useI18n } from "./i18n";

/**
 * Prices are stored and CHARGED in SAR. Other currencies are display-only estimates
 * (shown with "≈") so visitors from abroad understand the price.
 * Pegged currencies are exact; EUR / GBP / KWD are fallbacks refreshed from a free rates API (cached 12h).
 */
export interface Cur { code: string; ar: string; en: string; name: { ar: string; en: string }; dec: number; rate: number; prefix?: boolean }
export const CURRENCIES: Cur[] = [
  { code: "SAR", ar: "ر.س", en: "SAR", name: { ar: "ريال سعودي", en: "Saudi riyal" }, dec: 2, rate: 1 },
  { code: "USD", ar: "$", en: "$", name: { ar: "دولار أمريكي", en: "US dollar" }, dec: 2, rate: 1 / 3.75, prefix: true },
  { code: "AED", ar: "د.إ", en: "AED", name: { ar: "درهم إماراتي", en: "UAE dirham" }, dec: 2, rate: 3.6725 / 3.75 },
  { code: "QAR", ar: "ر.ق", en: "QAR", name: { ar: "ريال قطري", en: "Qatari riyal" }, dec: 2, rate: 3.64 / 3.75 },
  { code: "KWD", ar: "د.ك", en: "KWD", name: { ar: "دينار كويتي", en: "Kuwaiti dinar" }, dec: 3, rate: 0.082 },
  { code: "BHD", ar: "د.ب", en: "BHD", name: { ar: "دينار بحريني", en: "Bahraini dinar" }, dec: 3, rate: 0.376 / 3.75 },
  { code: "OMR", ar: "ر.ع", en: "OMR", name: { ar: "ريال عماني", en: "Omani rial" }, dec: 3, rate: 0.3845 / 3.75 },
  { code: "EUR", ar: "€", en: "€", name: { ar: "يورو", en: "Euro" }, dec: 2, rate: 0.23, prefix: true },
  { code: "GBP", ar: "£", en: "£", name: { ar: "جنيه إسترليني", en: "Pound sterling" }, dec: 2, rate: 0.2, prefix: true },
];
const KEY = "joryta_currency", RATES_KEY = "joryta_rates";
const LIVE = ["EUR", "GBP", "KWD"];   // pegged ones never need a live rate

interface C { code: string; setCode: (c: string) => void; money: (n: number) => string; cur: Cur; isSar: boolean }
const sar = CURRENCIES[0];
const Ctx = createContext<C>({ code: "SAR", setCode: () => {}, money: (n) => `${n.toFixed(2)} ${sar.ar}`, cur: sar, isSar: true });
export const useCurrency = () => useContext(Ctx);

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const { lang } = useI18n();
  const [code, setC] = useState("SAR");
  const [live, setLive] = useState<Record<string, number>>({});

  useEffect(() => {
    try { const v = localStorage.getItem(KEY); if (v && CURRENCIES.some((c) => c.code === v)) setC(v); } catch {}
    // refresh EUR/GBP/KWD at most every 12h; any failure just keeps the fallback rates
    (async () => {
      try {
        const cached = JSON.parse(localStorage.getItem(RATES_KEY) ?? "null");
        if (cached && Date.now() - cached.at < 12 * 3600_000) { setLive(cached.r); return; }
        const res = await fetch("https://open.er-api.com/v6/latest/SAR");
        const j = await res.json();
        const r: Record<string, number> = {};
        for (const k of LIVE) if (typeof j?.rates?.[k] === "number" && j.rates[k] > 0) r[k] = j.rates[k];
        if (Object.keys(r).length) { setLive(r); localStorage.setItem(RATES_KEY, JSON.stringify({ at: Date.now(), r })); }
      } catch {}
    })();
  }, []);

  const setCode = useCallback((c: string) => { setC(c); try { localStorage.setItem(KEY, c); } catch {} }, []);

  const value = useMemo<C>(() => {
    const base = CURRENCIES.find((c) => c.code === code) ?? sar;
    const cur = live[base.code] ? { ...base, rate: live[base.code] } : base;
    const money = (n: number) => {
      const v = (n * cur.rate).toLocaleString("en-US", { minimumFractionDigits: cur.dec, maximumFractionDigits: cur.dec });
      if (cur.code === "SAR") return `${v} ${lang === "ar" ? cur.ar : cur.en}`;
      const sym = lang === "ar" ? cur.ar : cur.en;
      return cur.prefix ? `≈ ${sym}${v}` : `≈ ${v} ${sym}`;
    };
    return { code: cur.code, setCode, money, cur, isSar: cur.code === "SAR" };
  }, [code, live, lang, setCode]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
