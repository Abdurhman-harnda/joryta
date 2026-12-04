"use client";
import { useI18n } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useUI } from "@/lib/ui-state";
import { SearchIcon } from "./AnimatedIcons";

const HINTS = ["ابحث عن مطويات الصف الرابع…", "توزيعات اليوم الوطني…", "طباعة أوراق A4…", "طباعة صور 10×15…", "توزيعات تخرج ونجاح…", "هدايا ومواليد…"];

/** Search pill with rotating suggestions + spinning gradient border. Opens the search palette. */
export default function HeaderSearch({ className = "" }: { className?: string }) {
  const { t } = useI18n();
  const { setSearchOpen } = useUI();
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((n) => (n + 1) % HINTS.length), 2800); return () => clearInterval(t); }, []);
  return (
    <motion.button type="button" onClick={() => setSearchOpen(true)} initial="rest" whileHover="hover" whileTap={{ scale: 0.98 }} aria-label={t("بحث")}
      className={`spin-border group relative flex h-11 w-full max-w-xs items-center gap-3 rounded-full ps-4 pe-3 text-sm text-neutral-500 shadow-sm transition-shadow hover:shadow-lg hover:shadow-brand-600/10 ${className}`}>
      <span className="text-neutral-700 transition-colors group-hover:text-brand-600"><SearchIcon className="h-5 w-5" /></span>
      <span className="relative h-5 flex-1 overflow-hidden text-start">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={i} className="absolute inset-x-0 top-0 truncate" initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -16, opacity: 0 }} transition={{ duration: 0.3 }}>
            {t(HINTS[i])}
          </motion.span>
        </AnimatePresence>
      </span>
    </motion.button>
  );
}
