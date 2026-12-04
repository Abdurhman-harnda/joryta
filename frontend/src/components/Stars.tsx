"use client";
import { useI18n } from "@/lib/i18n";
export default function Stars({ value, size = "h-4 w-4", onPick }: { value: number; size?: string; onPick?: (n: number) => void }) {
  const { t } = useI18n();
  return (
    <span className="inline-flex gap-0.5" dir="ltr" role={onPick ? "radiogroup" : "img"} aria-label={t("{0} من 5", [value])}>
      {[1, 2, 3, 4, 5].map((n) => {
        const on = value >= n - 0.25;
        const half = !on && value >= n - 0.75;
        const star = (
          <svg viewBox="0 0 24 24" className={`${size} ${on || half ? "text-amber-400" : "text-neutral-300"}`} fill={on ? "currentColor" : half ? "url(#h)" : "currentColor"}>
            {half && <defs><linearGradient id="h"><stop offset="50%" stopColor="#fbbf24" /><stop offset="50%" stopColor="#d4d4d4" /></linearGradient></defs>}
            <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z" />
          </svg>
        );
        return onPick
          ? <button type="button" key={n} onClick={() => onPick(n)} aria-label={t("{0} نجوم", [n])} className="transition hover:scale-110">{star}</button>
          : <span key={n}>{star}</span>;
      })}
    </span>
  );
}
