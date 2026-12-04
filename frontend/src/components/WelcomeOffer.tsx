"use client";
import { useI18n } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/lib/toast";
import { btnAccent } from "@/lib/ui";
import Icon from "./Icons";

const KEY = "joryta_welcome_v1";
const CODE = "WELCOME10";
const HIDE = /^\/(admin|login|register|checkout|cart|builder|i\/)/;

/** First-visit offer: shown once, after a short delay, to visitors who aren't signed in. */
export default function WelcomeOffer() {
  const { t } = useI18n();
  const path = usePathname();
  const auth = useAuth() as { user?: unknown; loading?: boolean } | null;
  const toast = useToast();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (auth?.loading || auth?.user || HIDE.test(path)) return;
    try { if (localStorage.getItem(KEY)) return; } catch { return; }
    const t = setTimeout(() => setOpen(true), 18000);
    return () => clearTimeout(t);
  }, [path, auth?.user, auth?.loading]);

  const close = () => { setOpen(false); try { localStorage.setItem(KEY, "1"); } catch {} };
  const copy = async () => {
    try { await navigator.clipboard.writeText(CODE); } catch {}
    toast(t("تم نسخ الكود — يُطبَّق في صفحة الدفع"));
    close();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-[90] flex items-end justify-center bg-black/50 p-4 sm:items-center" onClick={close}>
          <motion.div role="dialog" aria-label={t("عرض ترحيب")} initial={{ y: 40, scale: 0.96 }} animate={{ y: 0, scale: 1 }} exit={{ y: 30, opacity: 0 }}
            onClick={(e) => e.stopPropagation()} className="relative w-full max-w-sm overflow-hidden rounded-3xl bg-white p-7 text-center shadow-2xl">
            <div className="absolute -top-16 left-1/2 h-40 w-40 -translate-x-1/2 rounded-full bg-brand-600/30 blur-3xl" />
            <button onClick={close} aria-label={t("إغلاق")} className="absolute end-4 top-4 text-neutral-400 hover:text-black"><Icon name="x" className="h-5 w-5" /></button>
            <div className="relative">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-600 text-white"><Icon name="gift" className="h-7 w-7" /></span>
              <h2 className="mt-4 text-2xl font-black">{t("هدية الترحيب 🎁")}</h2>
              <p className="mt-2 text-sm text-neutral-500">{t("خصم 10% على أول طلب (للطلبات من 30 ر.س) عند التسجيل.")}</p>
              <div className="mt-4 rounded-xl border-2 border-dashed border-brand-600/50 bg-brand-50 py-3 text-2xl font-black tracking-widest text-brand-700" dir="ltr">{CODE}</div>
              <button onClick={copy} className={`${btnAccent} mt-4 w-full`}>{t("انسخ الكود")}</button>
              <button onClick={close} className="mt-2 text-xs text-neutral-400 hover:text-black">{t("لاحقاً")}</button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
