"use client";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, errorMessage } from "@/lib/api";
import Skeleton from "@/components/Skeleton";
import { STATUS_AR, card, money } from "@/lib/ui";
import type { AdminOrder, OrderStatusName } from "@/lib/types";

// The shop-floor view: each column is a stage, one tap moves the order to the next stage.
const FLOW: { s: OrderStatusName; hint: string }[] = [
  { s: "PendingPayment", hint: "ننتظر الدفع" },
  { s: "PendingProofApproval", hint: "معاينة بانتظار العميل" },
  { s: "InProduction", hint: "على الطابعة الآن" },
  { s: "ReadyForShipping", hint: "جاهز للتسليم" },
  { s: "Shipped", hint: "في الطريق" },
];
const next = (s: OrderStatusName) => FLOW[FLOW.findIndex((f) => f.s === s) + 1]?.s;
const age = (d: string) => {
  const m = Math.floor((Date.now() - new Date(d).getTime()) / 60000);
  return m < 60 ? `${m} د` : m < 1440 ? `${Math.floor(m / 60)} س` : `${Math.floor(m / 1440)} يوم`;
};
const summary = (o: AdminOrder) => [...o.standardItems.map((i) => `${i.productTitle ?? "منتج"} ×${i.quantity}`), ...o.customItems.map((c) => `${c.serviceName ?? "طباعة"} ×${c.quantity}`)].join("، ");

export default function Board() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["admin", "orders", ""], queryFn: () => api.adminOrders(), staleTime: 0, refetchInterval: 30_000 });
  const move = useMutation({
    mutationFn: (v: { id: string; s: OrderStatusName }) => api.setOrderStatus(v.id, v.s),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin"] }),
  });
  if (q.isLoading) return <Skeleton className="h-80" />;
  if (q.isError) return <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{errorMessage(q.error)}</p>;
  const orders = q.data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2"><h1 className="text-3xl font-extrabold">لوحة التشغيل</h1><span className="text-xs text-neutral-400">تتحدّث كل 30 ثانية</span></div>
      {move.isError && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{errorMessage(move.error)}</p>}
      <div className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-4 sm:mx-0 sm:px-0">
        {FLOW.map((col) => {
          const list = orders.filter((o) => o.status === col.s);
          const nx = next(col.s);
          return (
            <section key={col.s} className="w-72 shrink-0 space-y-3 rounded-2xl bg-neutral-50 p-3">
              <header className="flex items-baseline justify-between px-1"><div><b>{STATUS_AR[col.s]}</b><div className="text-[11px] text-neutral-400">{col.hint}</div></div><span className="rounded-full bg-white px-2.5 py-0.5 text-sm font-bold shadow-sm">{list.length}</span></header>
              {list.length === 0 && <p className="py-6 text-center text-xs text-neutral-400">لا توجد طلبات</p>}
              {list.map((o) => (
                <article key={o.id} className={`${card} space-y-2 p-3 text-sm`}>
                  <div className="flex items-center justify-between"><b>#{o.orderNumber}</b><span className="text-xs text-neutral-400">قبل {age(o.createdAt)}</span></div>
                  <div className="text-xs text-neutral-600">{o.customerName ?? "—"}</div>
                  <p className="line-clamp-2 text-xs leading-5 text-neutral-500">{summary(o)}</p>
                  <div className="flex items-center justify-between"><b className="text-brand-600">{money(o.totalAmount)}</b>
                    <Link href={`/orders/${o.id}/invoice`} className="text-xs text-neutral-500 underline">تذكرة</Link></div>
                  {nx && <button disabled={move.isPending} onClick={() => move.mutate({ id: o.id, s: nx })} className="w-full rounded-full bg-black py-2 text-xs font-bold text-white hover:bg-brand-600 disabled:opacity-40">انقل إلى «{STATUS_AR[nx]}» ←</button>}
                </article>
              ))}
            </section>
          );
        })}
      </div>
    </div>
  );
}
