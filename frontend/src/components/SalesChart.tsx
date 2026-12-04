"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, errorMessage } from "@/lib/api";
import { card, money } from "@/lib/ui";
import Skeleton from "./Skeleton";

/** Revenue per day (bars) + top sellers. Admin only. */
export default function SalesChart() {
  const [days, setDays] = useState(14);
  const q = useQuery({ queryKey: ["admin", "report", days], queryFn: () => api.adminReport(days), staleTime: 0 });
  const [hover, setHover] = useState<number | null>(null);
  if (q.isLoading) return <Skeleton className="h-64" />;
  if (q.isError || !q.data) return <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{errorMessage(q.error)}</p>;
  const r = q.data;
  const max = Math.max(1, ...r.days.map((d) => d.revenue));
  const W = 600, H = 170, pad = 6, bw = (W - pad * 2) / r.days.length;
  const sel = hover !== null ? r.days[hover] : null;

  return (
    <div className="space-y-4">
      <div className={`${card} p-5`}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold">المبيعات اليومية</h2>
          <div className="flex gap-1 text-xs">
            {[7, 14, 30].map((n) => <button key={n} onClick={() => setDays(n)} className={`rounded-full px-3 py-1 font-semibold ${days === n ? "bg-black text-white" : "bg-neutral-100 hover:bg-neutral-200"}`}>{n} يوم</button>)}
          </div>
        </div>
        <div className="mb-3 grid grid-cols-3 gap-3 text-center">
          {[["الإيراد", money(r.revenueTotal)], ["الطلبات", String(r.ordersTotal)], ["متوسط الطلب", money(r.avgOrder)]].map(([l, v]) => (
            <div key={l} className="rounded-xl bg-neutral-50 p-3"><div className="text-xs text-neutral-500">{l}</div><div className="text-lg font-black">{v}</div></div>
          ))}
        </div>
        <div className="h-5 text-center text-xs text-neutral-500">{sel ? `${new Date(sel.date).toLocaleDateString("ar-SA", { day: "numeric", month: "long" })} — ${sel.orders} طلب — ${money(sel.revenue)}` : "مرّر على العمود لتفاصيل اليوم"}</div>
        <svg viewBox={`0 0 ${W} ${H + 18}`} className="w-full" role="img" aria-label="الإيراد اليومي" direction="ltr">
          <line x1={0} x2={W} y1={H} y2={H} stroke="#e5e5e5" />
          {r.days.map((d, i) => {
            const h = d.revenue > 0 ? Math.max(3, (d.revenue / max) * (H - 10)) : 0;
            const x = pad + i * bw;
            return (
              <g key={d.date} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onClick={() => setHover(i)}>
                <rect x={x} y={0} width={bw} height={H + 18} fill="transparent" />
                <rect x={x + bw * 0.18} y={H - h} width={bw * 0.64} height={h} rx={3} fill={hover === i ? "#b509af" : "#d78ad4"} />
                {(days <= 14 || i % 3 === 0) && <text x={x + bw / 2} y={H + 13} textAnchor="middle" fontSize="10" fill="#737373">{Number(d.date.slice(8))}</text>}
              </g>
            );
          })}
        </svg>
      </div>

      <div className={`${card} p-5`}>
        <h2 className="mb-3 font-bold">الأكثر مبيعاً</h2>
        {r.top.length === 0 && <p className="text-sm text-neutral-500">لا توجد مبيعات في هذه الفترة.</p>}
        <ul className="space-y-2">
          {r.top.map((t, i) => (
            <li key={t.name} className="space-y-1">
              <div className="flex justify-between text-sm"><span><b className="text-brand-600">{i + 1}</b> {t.name} <span className="text-xs text-neutral-400">× {t.quantity}</span></span><b>{money(t.revenue)}</b></div>
              <div className="h-1.5 rounded-full bg-neutral-100"><div className="h-full rounded-full bg-brand-600" style={{ width: `${(t.revenue / r.top[0].revenue) * 100}%` }} /></div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
