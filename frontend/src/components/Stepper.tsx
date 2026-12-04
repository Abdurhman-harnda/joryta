"use client";
import { useI18n } from "@/lib/i18n";
import Icon from "./Icons";

export default function Stepper({ value, min = 1, max = 99999, onChange }: { value: number; min?: number; max?: number; onChange: (n: number) => void }) {
  const { t } = useI18n();
  const set = (n: number) => onChange(Math.min(max, Math.max(min, n)));
  const b = "flex h-10 w-10 items-center justify-center rounded-full text-neutral-700 transition hover:bg-neutral-100 disabled:opacity-30";
  return (
    <div className="inline-flex items-center rounded-full border border-neutral-200 bg-white p-0.5">
      <button type="button" className={b} disabled={value <= min} onClick={() => set(value - 1)} aria-label={t("إنقاص")}><Icon name="minus" className="h-4 w-4" /></button>
      <input
        type="number" value={value} min={min} max={max} dir="ltr"
        onChange={(e) => set(Number(e.target.value) || min)}
        className="w-16 appearance-none bg-transparent text-center text-sm font-semibold outline-none [&::-webkit-inner-spin-button]:appearance-none"
      />
      <button type="button" className={b} disabled={value >= max} onClick={() => set(value + 1)} aria-label={t("زيادة")}><Icon name="plus" className="h-4 w-4" /></button>
    </div>
  );
}
