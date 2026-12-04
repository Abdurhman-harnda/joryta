"use client";
import { useI18n } from "@/lib/i18n";
import { motion } from "motion/react";
import { useWishlist } from "@/lib/wishlist";
import { useToast } from "@/lib/toast";
import { HeartIcon } from "./AnimatedIcons";

export default function HeartButton({ id, className = "" }: { id: string; className?: string }) {
  const { t } = useI18n();
  const { has, toggle } = useWishlist();
  const toast = useToast();
  const on = has(id);
  return (
    <motion.button type="button" initial="rest" whileHover="hover" whileTap="tap" aria-pressed={on} aria-label={on ? t("إزالة من المفضلة") : t("إضافة إلى المفضلة")}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(id); toast(on ? t("أُزيل من المفضلة") : t("أُضيف إلى المفضلة")); }}
      className={`flex h-10 w-10 items-center justify-center rounded-full bg-white/95 shadow-md ring-1 ring-black/5 backdrop-blur transition-colors hover:bg-brand-50 ${on ? "text-brand-600" : "text-neutral-600"} ${className}`}>
      <HeartIcon filled={on} className="h-[22px] w-[22px]" />
    </motion.button>
  );
}
