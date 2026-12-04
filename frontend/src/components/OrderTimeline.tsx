"use client";
import { useI18n } from "@/lib/i18n";
import Icon from "./Icons";
import { STATUS_AR } from "@/lib/ui";

const FLOW = ["PendingPayment", "PendingProofApproval", "InProduction", "ReadyForShipping", "Shipped", "Completed"];

export default function OrderTimeline({ status, hasCustom }: { status: string; hasCustom: boolean }) {
  const { t } = useI18n();
  if (status === "Cancelled") return <div className="rounded-xl bg-neutral-100 px-4 py-2 text-sm text-neutral-500">{t("تم إلغاء هذا الطلب")}</div>;
  const steps = FLOW.filter((s) => hasCustom || s !== "PendingProofApproval");
  const cur = Math.max(0, steps.indexOf(status));
  return (
    <ol className="flex overflow-x-auto pb-1">
      {steps.map((s, i) => {
        const done = i < cur, now = i === cur;
        return (
          <li key={s} className="relative flex min-w-20 flex-1 flex-col items-center text-center">
            {i > 0 && <span className={`absolute end-1/2 top-4 -z-0 h-0.5 w-full ${i <= cur ? "bg-brand-600" : "bg-neutral-200"}`} />}
            <span className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition ${done ? "bg-brand-600 text-white" : now ? "bg-black text-white ring-4 ring-brand-100" : "bg-neutral-100 text-neutral-400"}`}>
              {done ? <Icon name="check" className="h-4 w-4" /> : i + 1}
            </span>
            <span className={`mt-2 text-[11px] leading-4 ${now ? "font-bold text-black" : "text-neutral-500"}`}>{t(STATUS_AR[s])}</span>
          </li>
        );
      })}
    </ol>
  );
}
