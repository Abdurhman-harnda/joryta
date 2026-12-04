"use client";
import { useI18n } from "@/lib/i18n";
import { motion } from "motion/react";

/** Small branded loader: the magenta diamond spins while 3 dots bounce. */
export default function PageLoader({ label, className = "" }: { label?: string; className?: string }) {
  const { t } = useI18n();
  label ??= t("جارٍ التحميل…");
  return (
    <div role="status" aria-live="polite" className={`flex min-h-[50vh] flex-col items-center justify-center gap-5 ${className}`}>
      <div className="relative h-16 w-16">
        <motion.span className="absolute inset-0 rounded-2xl border-2 border-brand-600/30"
          animate={{ rotate: [45, 225], scale: [1, 1.15, 1] }} transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }} />
        <motion.span className="absolute inset-3 rounded-lg bg-brand-600"
          animate={{ rotate: [45, 405], borderRadius: ["12%", "50%", "12%"] }} transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }} />
      </div>
      <div className="flex items-center gap-2 text-sm text-neutral-500">
        {label}
        <span className="flex gap-1">
          {[0, 1, 2].map((i) => (
            <motion.span key={i} className="h-1.5 w-1.5 rounded-full bg-neutral-400" animate={{ y: [0, -4, 0] }} transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.15 }} />
          ))}
        </span>
      </div>
    </div>
  );
}
