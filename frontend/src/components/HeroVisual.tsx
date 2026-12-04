"use client";
import { motion } from "motion/react";
import { useI18n } from "@/lib/i18n";
import Icon, { type IconName } from "./Icons";

const CARDS: { icon: IconName; t: string; d: string; pos: string; delay: number; dark?: boolean }[] = [
  { icon: "book", t: "مطويات جاهزة", d: "لكل مادة وصف", pos: "start-[6%] top-[8%]", delay: 0 },
  { icon: "gift", t: "توزيعات", d: "مناسبات ومدارس", pos: "end-[4%] top-[24%]", delay: 0.8, dark: true },
  { icon: "printer", t: "طباعة A4", d: "خفيف أو مقوى", pos: "start-[2%] top-[52%]", delay: 1.6 },
  { icon: "star", t: "صور 10×15", d: "جاهزة خلال 24 ساعة", pos: "end-[8%] bottom-[8%]", delay: 2.4 },
];

/** Occasion-neutral hero art: brand-coloured panel with floating service cards. No photo needed. */
export default function HeroVisual() {
  const { t } = useI18n();
  return (
    <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] border border-brand-100 bg-gradient-to-br from-brand-50 via-white to-brand-100 shadow-2xl shadow-brand-600/20">
      <div className="absolute inset-0 opacity-[.35]" style={{ backgroundImage: "radial-gradient(#b509af33 1.2px, transparent 1.2px)", backgroundSize: "22px 22px" }} />
      {/* rotating diamond */}
      <motion.div className="absolute left-1/2 top-1/2 h-48 w-48 -translate-x-1/2 -translate-y-1/2 rounded-[2.5rem] bg-brand-600 shadow-2xl shadow-brand-600/40"
        animate={{ rotate: [45, 135, 45], scale: [1, 1.06, 1] }} transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }} />
      <motion.div className="absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-[3.5rem] border-2 border-brand-600/20"
        animate={{ rotate: [45, -45, 45] }} transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }} />
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 !text-[#fff]"><Icon name="gift" weight="fill" className="h-20 w-20" /></div>

      {CARDS.map((c) => (
        <motion.div key={c.t} className={`absolute ${c.pos} flex items-center gap-3 rounded-2xl p-3 pe-5 shadow-xl backdrop-blur ${c.dark ? "bg-black text-white" : "bg-white/95 text-black"}`}
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: [0, -10, 0] }}
          transition={{ opacity: { delay: 0.4 + c.delay / 3 }, y: { duration: 5, repeat: Infinity, ease: "easeInOut", delay: c.delay } }}>
          <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${c.dark ? "bg-brand-600" : "bg-brand-50 text-brand-600"}`}><Icon name={c.icon} className="h-6 w-6" /></span>
          <span><span className="block text-sm font-bold">{t(c.t)}</span><span className={`block text-[11px] ${c.dark ? "text-neutral-400" : "text-neutral-500"}`}>{t(c.d)}</span></span>
        </motion.div>
      ))}
    </div>
  );
}
