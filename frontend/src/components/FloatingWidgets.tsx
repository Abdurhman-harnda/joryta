"use client";
import { useI18n } from "@/lib/i18n";
import { useState } from "react";
import { motion, useMotionValueEvent, useScroll } from "motion/react";
import Icon from "./Icons";

const WA = process.env.NEXT_PUBLIC_WHATSAPP; // e.g. 9665XXXXXXXX

export default function FloatingWidgets() {
  const { t } = useI18n();
  const { scrollY, scrollYProgress } = useScroll();
  const [showTop, setShowTop] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => setShowTop(y > 700));
  return (
    <>
      <motion.div style={{ scaleX: scrollYProgress }} className="fixed inset-x-0 top-0 z-[70] h-0.5 rtl:origin-right ltr:origin-left bg-brand-600" />
      {WA && (
        <a href={`https://wa.me/${WA}?text=${encodeURIComponent("مرحباً جوريتا، أحتاج مساعدة")}`} target="_blank" rel="noreferrer" aria-label={t("تواصل عبر واتساب")}
          className="fixed bottom-24 start-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-xl transition hover:scale-110 md:bottom-6">
          <Icon name="whatsapp" weight="fill" className="h-8 w-8" />
        </a>
      )}
      <motion.button initial={false} animate={{ opacity: showTop ? 1 : 0, y: showTop ? 0 : 20, pointerEvents: showTop ? "auto" : "none" }}
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label={t("للأعلى")}
        className="fixed bottom-24 end-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-black text-white shadow-xl transition hover:bg-brand-600 md:bottom-6">
        <Icon name="up" />
      </motion.button>
    </>
  );
}
