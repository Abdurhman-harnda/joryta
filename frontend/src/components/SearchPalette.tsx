"use client";
import { useI18n } from "@/lib/i18n";
import { useCurrency } from "@/lib/currency";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import { api, assetUrl } from "@/lib/api";
import { useUI } from "@/lib/ui-state";
import { serviceHref } from "@/lib/favors";
import Icon from "./Icons";
import SafeImg from "./SafeImg";

// Arabic-friendly matching: ignore diacritics and alef/yeh/teh-marbuta variants
const norm = (s: string) => s.toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").trim();

export default function SearchPalette() {
  const { t, tx } = useI18n();
  const { money } = useCurrency();
  const { searchOpen, setSearchOpen } = useUI();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const products = useQuery({ queryKey: ["products", "all"], queryFn: () => api.products(), enabled: searchOpen });
  const services = useQuery({ queryKey: ["services"], queryFn: api.services, enabled: searchOpen });
  const close = () => { setSearchOpen(false); setQ(""); };

  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      const typing = ["INPUT", "TEXTAREA", "SELECT"].includes((e.target as HTMLElement)?.tagName);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearchOpen(!searchOpen); }
      else if (e.key === "/" && !typing) { e.preventDefault(); setSearchOpen(true); }
      else if (e.key === "Escape" && searchOpen) close();
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [searchOpen]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (searchOpen) setTimeout(() => input.current?.focus(), 50); }, [searchOpen]);

  const nq = norm(q);
  const found = useMemo(() => {
    const sv = (services.data ?? []).filter((s) => !nq || norm(`${t(s.serviceNameAr)} ${s.descriptionAr ?? ""}`).includes(nq)).slice(0, 4);
    const pr = (products.data ?? []).filter((p) => !nq || norm(`${p.titleAr} ${p.titleEn ?? ""} ${p.categoryNameAr ?? ""}`).includes(nq)).slice(0, 6);
    return { sv, pr };
  }, [nq, services.data, products.data]);
  const go = (href: string) => { close(); router.push(href); };
  const first = found.sv[0] ? serviceHref(found.sv[0].serviceSlug) : found.pr[0] ? `/products/${found.pr[0].id}` : null;

  return (
    <AnimatePresence>
      {searchOpen && (
        <motion.div className="fixed inset-0 z-[60] flex items-start justify-center bg-black/50 p-4 pt-[10vh] backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close}>
          <motion.div initial={{ y: -20, scale: 0.97 }} animate={{ y: 0, scale: 1 }} exit={{ y: -10, opacity: 0 }} onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center gap-3 border-b border-neutral-100 px-5">
              <Icon name="search" className="h-5 w-5 text-neutral-400" />
              <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && first && go(first)}
                placeholder={t("ابحث عن منتج أو خدمة طباعة…")} className="w-full bg-transparent py-5 text-base outline-none placeholder:text-neutral-400" />
              <kbd className="hidden rounded-md border border-neutral-200 px-2 py-0.5 text-xs text-neutral-400 sm:block">Esc</kbd>
            </div>
            <div className="max-h-[60vh] overflow-y-auto p-3">
              {(products.isLoading || services.isLoading) && <p className="p-4 text-sm text-neutral-500">{t("جارٍ التحميل…")}</p>}
              {found.sv.length > 0 && <div className="px-3 pb-1 pt-2 text-xs font-bold text-brand-600">{t("خدمات الطباعة")}</div>}
              {found.sv.map((s) => (
                <button key={s.id} onClick={() => go(serviceHref(s.serviceSlug))} className="flex w-full items-center gap-3 rounded-xl p-3 text-start transition hover:bg-neutral-50">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-black text-white"><Icon name="printer" /></span>
                  <span className="flex-1 font-medium">{t(s.serviceNameAr)}</span>
                  <span className="text-sm text-neutral-500">{t("من")} {money(s.basePrice)}</span>
                </button>
              ))}
              {found.pr.length > 0 && <div className="px-3 pb-1 pt-3 text-xs font-bold text-brand-600">{t("المنتجات")}</div>}
              {found.pr.map((p) => (
                <button key={p.id} onClick={() => go(`/products/${p.id}`)} className="flex w-full items-center gap-3 rounded-xl p-3 text-start transition hover:bg-neutral-50">
                  <span className="h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-neutral-100"><SafeImg src={p.mainImageUrl ? assetUrl(p.mainImageUrl) : null} alt="" className="h-full w-full object-cover" /></span>
                  <span className="flex-1 font-medium">{tx(p.titleAr, p.titleEn)}</span>
                  <span className="text-sm font-bold">{money(p.basePrice)}</span>
                </button>
              ))}
              {!products.isLoading && !services.isLoading && found.sv.length + found.pr.length === 0 && (
                <p className="p-8 text-center text-sm text-neutral-500">{t("لا توجد نتائج لـ «")}{q}»</p>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
