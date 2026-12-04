"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useI18n } from "@/lib/i18n";
import { useTheme, type Theme } from "@/lib/theme";
import { CURRENCIES, useCurrency } from "@/lib/currency";

const Sun = () => <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>;
const Moon = () => <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z" /></svg>;
const Auto = () => <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" /></svg>;
const Globe = () => <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.6 2.7 3.9 5.7 3.9 9s-1.3 6.3-3.9 9c-2.6-2.7-3.9-5.7-3.9-9S9.4 5.7 12 3z" /></svg>;

/** One button in the header: language, theme and currency in a small popover. */
export default function Preferences({ className = "" }: { className?: string }) {
  const { t, lang, setLang } = useI18n();
  const { theme, setTheme, resolved } = useTheme();
  const { code, setCode, isSar } = useCurrency();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    const click = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", click); document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", click); document.removeEventListener("keydown", key); };
  }, [open]);

  const seg = (on: boolean) => `flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition ${on ? "bg-black text-white" : "text-neutral-600 hover:bg-neutral-100"}`;
  const themes: { v: Theme; label: string; icon: React.ReactNode }[] = [
    { v: "light", label: t("فاتح"), icon: <Sun /> }, { v: "dark", label: t("داكن"), icon: <Moon /> }, { v: "system", label: t("تلقائي"), icon: <Auto /> },
  ];

  return (
    <div ref={box} className={`relative ${className}`}>
      <button onClick={() => setOpen((o) => !o)} aria-haspopup="dialog" aria-expanded={open} aria-label={t("اللغة والمظهر والعملة")} data-testid="prefs"
        className="flex h-11 items-center gap-1 rounded-full px-2.5 text-neutral-800 transition-colors hover:bg-brand-50 hover:text-brand-600">
        <Globe /><span className="text-xs font-bold">{lang === "ar" ? "ع" : "EN"}</span>
        {mounted && resolved === "dark" && <span className="sr-only">{t("داكن")}</span>}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div role="dialog" aria-label={t("اللغة والمظهر والعملة")} initial={{ opacity: 0, y: -6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.15 }}
            className="absolute end-0 top-full z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] space-y-4 rounded-2xl border border-neutral-200 bg-white p-4 text-sm shadow-2xl">
            <div>
              <div className="mb-2 text-xs font-bold text-neutral-500">{t("اللغة")}</div>
              <div className="flex gap-1 rounded-xl bg-neutral-50 p-1">
                <button className={seg(lang === "ar")} onClick={() => setLang("ar")} lang="ar">العربية</button>
                <button className={seg(lang === "en")} onClick={() => setLang("en")} lang="en">English</button>
              </div>
            </div>
            <div>
              <div className="mb-2 text-xs font-bold text-neutral-500">{t("المظهر")}</div>
              <div className="flex gap-1 rounded-xl bg-neutral-50 p-1">
                {themes.map((x) => <button key={x.v} className={seg(theme === x.v)} onClick={() => setTheme(x.v)} aria-pressed={theme === x.v}>{x.icon}{x.label}</button>)}
              </div>
            </div>
            <div>
              <div className="mb-2 text-xs font-bold text-neutral-500">{t("العملة")}</div>
              <div className="grid grid-cols-3 gap-1.5">
                {CURRENCIES.map((c) => (
                  <button key={c.code} onClick={() => setCode(c.code)} aria-pressed={code === c.code} title={c.name[lang]}
                    className={`rounded-lg border px-2 py-1.5 text-xs font-semibold transition ${code === c.code ? "border-brand-600 bg-brand-50 text-brand-700" : "border-neutral-200 text-neutral-700 hover:border-neutral-400"}`}>{c.code}</button>
                ))}
              </div>
              {!isSar && <p className="mt-2 text-[11px] leading-5 text-neutral-500">{t("الأسعار بعملتك تقريبية للعرض فقط — الدفع والفواتير بالريال السعودي.")}</p>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
