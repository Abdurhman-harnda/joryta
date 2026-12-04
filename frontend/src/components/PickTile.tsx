"use client";
import { useI18n } from "@/lib/i18n";
import { useCurrency } from "@/lib/currency";
import { motion } from "motion/react";
import Icon, { type IconName } from "./Icons";

/** Big picture tile used for every "pick one / pick many" choice (builder + product page). Photo when we have one, icon otherwise. */
export default function PickTile({ label, price, img, icon = "shield", on, onClick, multi, compact }: {
  label: string; price: number; img?: string | null; icon?: IconName; on: boolean; onClick: () => void; multi?: boolean; compact?: boolean;
}) {
  const { t } = useI18n();
  const { money } = useCurrency();
  return (
    <motion.button type="button" whileTap={{ scale: 0.97 }} onClick={onClick} aria-pressed={on}
      className={`relative overflow-hidden rounded-2xl border-2 bg-white text-center transition ${on ? "border-brand-600 shadow-lg shadow-brand-600/15" : "border-neutral-200 hover:border-neutral-400"}`}>
      <div className={`relative ${compact ? "aspect-[4/3]" : "aspect-square"} ${on ? "bg-brand-50" : "bg-neutral-50"}`}>
        {img
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={img} alt={label} loading="lazy" className="h-full w-full object-cover" />
          : <div className={`flex h-full w-full items-center justify-center ${on ? "text-brand-600" : "text-neutral-400"}`}><Icon name={icon} className="h-1/2 w-1/2" /></div>}
        <span className={`absolute end-2 top-2 flex h-7 w-7 items-center justify-center rounded-full shadow transition ${on ? "scale-100 bg-brand-600 text-white" : multi ? "scale-100 bg-white/90 text-neutral-500" : "scale-0"}`}>
          <Icon name={on ? "check" : "plus"} className="h-4 w-4" />
        </span>
      </div>
      <div className="p-2.5">
        <div className="text-sm font-bold leading-snug">{label}</div>
        <div className="mt-0.5 text-xs text-neutral-500">{price > 0 ? `+ ${money(price)}` : t("بدون زيادة")}</div>
      </div>
    </motion.button>
  );
}
