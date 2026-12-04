"use client";
import { useI18n } from "@/lib/i18n";
import { useCurrency } from "@/lib/currency";
import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import Skeleton from "@/components/Skeleton";
import { Reveal } from "@/components/Motion";
import { STATUS_AR, STATUS_STYLE, card } from "@/lib/ui";

export default function Orders() {
  const { t, date } = useI18n();
  const { money } = useCurrency();
  const { user, loading } = useAuth();
  const router = useRouter();
  const orders = useQuery({ queryKey: ["orders"], queryFn: api.myOrders, enabled: !!user, staleTime: 0, refetchOnMount: "always" });
  useEffect(() => { if (!loading && !user) router.replace("/login?next=/orders"); }, [loading, user, router]);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-3xl font-extrabold">{t("طلباتي")}</h1>
      {(loading || orders.isLoading) && <div className="space-y-4"><Skeleton className="h-28" /><Skeleton className="h-28" /></div>}
      {orders.isError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          {t("تعذر تحميل الطلبات:")} {errorMessage(orders.error)}
          <button onClick={() => orders.refetch()} className="ms-3 font-bold underline">{t("إعادة المحاولة")}</button>
        </div>
      )}
      {orders.data?.length === 0 && <div className="rounded-2xl bg-neutral-50 py-16 text-center text-neutral-500">{t("لا توجد طلبات بعد.")} <Link href="/products" className="font-bold text-brand-600">{t("ابدأ التسوق")}</Link></div>}
      {orders.data?.map((o, i) => {
        const needsAction = o.customItems.some((c) => c.digitalProofUrl && !c.proofApproved);
        const count = o.standardItems.reduce((s, x) => s + x.quantity, 0) + o.customItems.reduce((s, x) => s + x.quantity, 0);
        return (
          <Reveal key={o.id} delay={Math.min(i, 5) * 0.05}>
            <Link href={`/orders/${o.id}`} className={`${card} block p-5 transition hover:-translate-y-0.5 hover:border-neutral-400 hover:shadow-lg`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-lg font-extrabold">{t("طلب #")}{o.orderNumber}</div>
                  <div className="text-xs text-neutral-400">{date(o.createdAt, { year: "numeric", month: "long", day: "numeric" })} — {count} {t("قطعة")}</div>
                </div>
                <span className={`rounded-full px-4 py-1.5 text-xs font-semibold ${STATUS_STYLE[o.status] ?? "bg-neutral-100"}`}>{t(STATUS_AR[o.status] ?? o.status)}</span>
              </div>
              <div className="mt-3 flex items-end justify-between">
                {needsAction ? <span className="rounded-full bg-brand-600 px-3 py-1 text-xs font-bold text-white">{t("بانتظار اعتمادك للتصميم")}</span> : <span className="text-sm text-neutral-500">{o.standardItems[0]?.productTitle ?? o.customItems[0]?.serviceName ?? ""}{o.standardItems.length + o.customItems.length > 1 && t(" وغيرها")}</span>}
                <span className="text-xl font-extrabold text-brand-600">{money(o.totalAmount)}</span>
              </div>
            </Link>
          </Reveal>
        );
      })}
    </div>
  );
}
