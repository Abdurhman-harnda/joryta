"use client";
import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { isAdmin } from "@/lib/roles";
import Skeleton from "@/components/Skeleton";
import SalesChart from "@/components/SalesChart";
import { Reveal } from "@/components/Motion";
import { STATUS_AR, STATUS_STYLE, btnGhost, card, money } from "@/lib/ui";

export default function Dashboard() {
  const { user } = useAuth();
  const [tg, setTg] = useState<string>("");
  const stats = useQuery({ queryKey: ["admin", "stats"], queryFn: api.adminStats, staleTime: 0 });

  if (stats.isLoading) return <div className="grid gap-4 sm:grid-cols-2"><Skeleton className="h-32" /><Skeleton className="h-32" /><Skeleton className="h-32" /><Skeleton className="h-32" /></div>;
  if (stats.isError) return <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{errorMessage(stats.error)}</p>;
  const s = stats.data!;
  const pending = s.byStatus["PendingProofApproval"] ?? 0;
  const tiles: { l: string; v: string; accent?: boolean; href?: string }[] = [
    { l: "إجمالي الطلبات", v: String(s.totalOrders) },
    { l: "الإيرادات (دون الملغي)", v: money(s.revenue) },
    { l: "بانتظار اعتماد التصميم", v: String(pending), accent: pending > 0 },
    { l: "طلبات خاصة جديدة", v: String(s.pendingRequests), accent: s.pendingRequests > 0, href: "/admin/requests" },
    { l: "منتجات قاربت على النفاد", v: String(s.lowStockProducts), accent: s.lowStockProducts > 0, href: "/admin/products" },
    { l: isAdmin(user) ? "منتجات / خدمات نشطة" : "قيد التنفيذ", v: isAdmin(user) ? `${s.activeProducts} / ${s.activeServices}` : String(s.byStatus["InProduction"] ?? 0) },
  ];

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-extrabold">لوحة المعلومات</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        {tiles.map((t, i) => (
          <Reveal key={t.l} delay={i * 0.07}>
            <Link href={t.href ?? "/admin/orders"} className={`${card} block p-6 transition hover:-translate-y-0.5 hover:shadow-lg ${t.accent ? "border-brand-600 bg-brand-50" : ""}`}>
              <div className="text-sm text-neutral-500">{t.l}</div>
              <div className={`mt-2 text-4xl font-black ${t.accent ? "text-brand-600" : ""}`}>{t.v}</div>
            </Link>
          </Reveal>
        ))}
      </div>
      {isAdmin(user) && <SalesChart />}
      {isAdmin(user) && (
        <div className={`${card} flex flex-wrap items-center gap-3 p-5`}>
          <div className="min-w-48 flex-1"><b>تنبيهات تيليجرام والإيميل</b><p className="text-xs text-neutral-500">اضغط للتجربة — إذا فشل الإرسال سيظهر السبب الحقيقي هنا.</p></div>
          <button className={`${btnGhost} !px-4 !py-2`} onClick={async () => { setTg("…"); try { const r = await api.telegramTest(); setTg(`${r.ok ? "✅" : "❌"} ${r.detail} — الإيميل: ${r.email ? "مفعّل" : "غير مفعّل"}`); } catch (e) { setTg("❌ " + errorMessage(e)); } }}>اختبار التنبيه</button>
          {tg && <p className="w-full break-words text-sm" dir="auto">{tg}</p>}
        </div>
      )}
      <div className={`${card} p-6`}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-bold">الطلبات حسب الحالة</h2>
          <Link href="/admin/orders" className="text-sm font-bold text-brand-600">إدارة الطلبات ←</Link>
        </div>
        <div className="flex flex-wrap gap-2">
          {Object.entries(s.byStatus).map(([k, v]) => (
            <span key={k} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${STATUS_STYLE[k] ?? "bg-neutral-100"}`}>{STATUS_AR[k] ?? k}: {v}</span>
          ))}
          {Object.keys(s.byStatus).length === 0 && <span className="text-sm text-neutral-500">لا توجد طلبات بعد.</span>}
        </div>
      </div>
    </div>
  );
}
