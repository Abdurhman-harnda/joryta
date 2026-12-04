"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, errorMessage } from "@/lib/api";
import Modal, { Field } from "@/components/Modal";
import Skeleton from "@/components/Skeleton";
import { STATUS_AR, STATUS_STYLE, btn, btnGhost, card, input, money, customerWaLink } from "@/lib/ui";
import type { AdminCustomer } from "@/lib/types";

const SORTS = { recent: "الأحدث", spent: "الأكثر شراءً", orders: "الأكثر طلبات", last: "آخر طلب" } as const;
type Sort = keyof typeof SORTS;

function tags(c: AdminCustomer) {
  const t: { l: string; c: string }[] = [];
  if (c.ordersCount === 0) t.push({ l: "لم يطلب بعد", c: "bg-neutral-100 text-neutral-500" });
  if (c.totalSpent >= 500) t.push({ l: "VIP", c: "bg-black text-white" });
  if (c.ordersCount >= 3) t.push({ l: "عميل دائم", c: "bg-brand-100 text-brand-700" });
  if (c.cancelledCount >= 2) t.push({ l: "يلغي كثير", c: "bg-red-50 text-red-600" });
  if (c.requestsCount > 0) t.push({ l: "طلبات خاصة", c: "bg-neutral-100 text-neutral-700" });
  return t;
}
const day = (d: string | null) => (d ? new Date(d).toLocaleDateString("ar-SA") : "—");
const ago = (d: string | null) => {
  if (!d) return "—";
  const n = Math.floor((Date.now() - new Date(d).getTime()) / 86_400_000);
  return n <= 0 ? "اليوم" : n === 1 ? "أمس" : `قبل ${n} يوم`;
};

function GiveDiscount({ c, onDone }: { c: AdminCustomer; onDone: () => void }) {
  const [type, setType] = useState<"percent" | "fixed">("percent");
  const [value, setValue] = useState(10);
  const [days, setDays] = useState(7);
  const [min, setMin] = useState(0);
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const make = useMutation({
    mutationFn: () => {
      const gen = `G${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
      const exp = new Date(Date.now() + days * 86_400_000).toISOString();
      return api.saveCoupon(null, { code: gen, discountType: type, value, minSubtotal: min, maxUses: 1, userId: c.id, expiresAt: exp, isActive: true, note: `هدية لـ ${c.fullName}` }).then(() => gen);
    },
    onSuccess: (g) => { setCode(g); setErr(""); onDone(); },
    onError: (e) => setErr(errorMessage(e)),
  });
  const msg = `هلا ${c.fullName} 🌷\nجوريتا تهديك خصم ${type === "percent" ? `${value}%` : `${value} ريال`} على طلبك القادم.\nالكود: ${code}\nصالح ${days} أيام، مرة واحدة.`;
  return (
    <div className="space-y-3 rounded-2xl bg-brand-50 p-4">
      <b className="text-brand-800">امنح هذا العميل خصماً خاصاً</b>
      {code ? (
        <div className="space-y-3">
          <div className="rounded-xl bg-white p-3 text-center"><div className="text-xs text-neutral-500">الكود</div><div className="text-2xl font-black tracking-widest" dir="ltr">{code}</div></div>
          <a className={`${btn} w-full`} href={customerWaLink(c.phoneNumber, msg)} target="_blank" rel="noreferrer">أرسله عبر واتساب</a>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Field label="النوع"><select className={input} value={type} onChange={(e) => setType(e.target.value as "percent" | "fixed")}><option value="percent">نسبة %</option><option value="fixed">مبلغ ثابت (ريال)</option></select></Field>
            <Field label="القيمة"><input className={input} type="number" min={1} value={value} onChange={(e) => setValue(+e.target.value)} /></Field>
            <Field label="صالح لمدة (أيام)"><input className={input} type="number" min={1} value={days} onChange={(e) => setDays(+e.target.value)} /></Field>
            <Field label="أقل مبلغ للطلب"><input className={input} type="number" min={0} value={min} onChange={(e) => setMin(+e.target.value)} /></Field>
          </div>
          {err && <p className="text-sm text-red-600">{err}</p>}
          <button className={`${btn} w-full`} disabled={make.isPending || value <= 0} onClick={() => make.mutate()}>{make.isPending ? "…" : "إنشاء الكود"}</button>
        </>
      )}
    </div>
  );
}

function Detail({ id, onClose }: { id: string; onClose: () => void }) {
  const qc = useQueryClient();
  const d = useQuery({ queryKey: ["admin", "customer", id], queryFn: () => api.adminCustomer(id), staleTime: 0 });
  const c = d.data?.customer;
  return (
    <Modal title={c?.fullName ?? "العميل"} onClose={onClose}>
      {d.isLoading && <Skeleton className="h-48" />}
      {d.isError && <p className="text-sm text-red-600">{errorMessage(d.error)}</p>}
      {d.data && c && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span dir="ltr" className="font-bold">{c.phoneNumber}</span>
            {c.email && <span className="text-neutral-500" dir="ltr">{c.email}</span>}
            <a className={`${btnGhost} !px-3 !py-1.5 text-xs`} href={customerWaLink(c.phoneNumber)} target="_blank" rel="noreferrer">واتساب</a>
            <a className={`${btnGhost} !px-3 !py-1.5 text-xs`} href={`tel:${c.phoneNumber}`}>اتصال</a>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[["الطلبات", String(c.ordersCount)], ["إجمالي الشراء", money(c.totalSpent)], ["متوسط الطلب", money(c.avgOrder)], ["الملغي", String(c.cancelledCount)]].map(([l, v]) => (
              <div key={l} className="rounded-xl bg-neutral-50 p-3 text-center"><div className="text-xs text-neutral-500">{l}</div><div className="font-black">{v}</div></div>
            ))}
          </div>
          <p className="text-xs text-neutral-500">انضم {day(c.createdAt)} — آخر طلب {ago(c.lastOrderAt)}</p>

          <GiveDiscount c={c} onDone={() => { qc.invalidateQueries({ queryKey: ["admin", "customer", id] }); qc.invalidateQueries({ queryKey: ["admin", "coupons"] }); }} />

          <section><h3 className="mb-2 font-bold">طلباته</h3>
            {d.data.orders.length === 0 && <p className="text-sm text-neutral-400">لا توجد طلبات.</p>}
            <div className="space-y-2">{d.data.orders.map((o) => (
              <Link key={o.id} href={`/orders/${o.id}`} className="flex items-center justify-between gap-2 rounded-xl border border-neutral-100 px-3 py-2 text-sm hover:border-black">
                <span><b>#{o.orderNumber}</b> <span className="text-xs text-neutral-400">{day(o.createdAt)}</span></span>
                <span className="flex items-center gap-2"><b>{money(o.totalAmount)}</b><span className={`rounded-full px-2 py-0.5 text-xs ${STATUS_STYLE[o.status] ?? ""}`}>{STATUS_AR[o.status] ?? o.status}</span></span>
              </Link>))}</div>
          </section>
          {d.data.requests.length > 0 && <section><h3 className="mb-2 font-bold">طلباته الخاصة</h3>
            <ul className="space-y-1 text-sm">{d.data.requests.map((r) => <li key={r.id} className="rounded-lg bg-neutral-50 px-3 py-2">{r.title} <span className="text-xs text-neutral-400">— {r.status}</span></li>)}</ul></section>}
          {d.data.coupons.length > 0 && <section><h3 className="mb-2 font-bold">أكواده الخاصة</h3>
            <ul className="space-y-1 text-sm">{d.data.coupons.map((k) => <li key={k.id} className="flex justify-between rounded-lg bg-neutral-50 px-3 py-2"><b dir="ltr">{k.code}</b><span className="text-xs text-neutral-500">{k.discountType === "percent" ? `${k.value}%` : money(k.value)} • {k.usedCount > 0 ? "مستخدم" : k.expiresAt && new Date(k.expiresAt) < new Date() ? "منتهي" : "فعّال"}</span></li>)}</ul></section>}
        </div>
      )}
    </Modal>
  );
}

export default function AdminCustomers() {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("recent");
  const [open, setOpen] = useState<string | null>(null);
  const list = useQuery({ queryKey: ["admin", "customers"], queryFn: api.adminCustomers, staleTime: 0 });

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    const r = (list.data ?? []).filter((c) => !t || c.fullName.toLowerCase().includes(t) || c.phoneNumber.includes(t) || (c.email ?? "").toLowerCase().includes(t));
    const by: Record<Sort, (a: AdminCustomer, b: AdminCustomer) => number> = {
      recent: (a, b) => +new Date(b.createdAt) - +new Date(a.createdAt),
      spent: (a, b) => b.totalSpent - a.totalSpent,
      orders: (a, b) => b.ordersCount - a.ordersCount,
      last: (a, b) => +new Date(b.lastOrderAt ?? 0) - +new Date(a.lastOrderAt ?? 0),
    };
    return [...r].sort(by[sort]);
  }, [list.data, q, sort]);

  const all = list.data ?? [];
  const week = Date.now() - 7 * 86_400_000;
  const tiles = [
    ["كل العملاء", all.length], ["جدد هذا الأسبوع", all.filter((c) => +new Date(c.createdAt) > week).length],
    ["اشتروا مرة أو أكثر", all.filter((c) => c.ordersCount > 0).length], ["عملاء دائمون (3+)", all.filter((c) => c.ordersCount >= 3).length],
  ];
  const csv = () => {
    const head = ["الاسم", "الجوال", "الإيميل", "الدور", "تاريخ التسجيل", "عدد الطلبات", "الملغي", "إجمالي الشراء", "متوسط الطلب", "آخر طلب", "طلبات خاصة"];
    const lines = rows.map((c) => [c.fullName, c.phoneNumber, c.email ?? "", c.role, c.createdAt, c.ordersCount, c.cancelledCount, c.totalSpent, c.avgOrder, c.lastOrderAt ?? "", c.requestsCount]);
    const body = [head, ...lines].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + body], { type: "text/csv;charset=utf-8" }));
    a.download = "joryta-customers.csv"; a.click();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl font-extrabold">العملاء</h1><button className={`${btnGhost} !px-4 !py-2`} onClick={csv} disabled={!rows.length}>تصدير CSV</button></div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map(([l, v]) => <div key={l} className={`${card} p-4`}><div className="text-xs text-neutral-500">{l}</div><div className="text-3xl font-black">{v}</div></div>)}
      </div>
      <div className="flex flex-wrap gap-2">
        <input className={`${input} min-w-48 flex-1`} placeholder="ابحث بالاسم أو الجوال أو الإيميل" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className={`${input} !w-auto`} value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
          {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      {list.isLoading && <Skeleton className="h-48" />}
      {list.isError && <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{errorMessage(list.error)}</p>}
      <div className="space-y-2">
        {rows.map((c) => (
          <button key={c.id} onClick={() => setOpen(c.id)} className={`${card} flex w-full flex-wrap items-center gap-3 p-4 text-start transition hover:border-black`}>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-100 font-black text-brand-700">{c.fullName.trim()[0]}</span>
            <span className="min-w-40 flex-1">
              <b>{c.fullName}</b>
              <span className="block text-xs text-neutral-400" dir="ltr">{c.phoneNumber}</span>
              <span className="mt-1 flex flex-wrap gap-1">{tags(c).map((t) => <span key={t.l} className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${t.c}`}>{t.l}</span>)}</span>
            </span>
            <span className="grid grid-cols-3 gap-4 text-center text-xs text-neutral-500">
              <span><b className="block text-base text-black">{c.ordersCount}</b>طلب</span>
              <span><b className="block text-base text-black">{money(c.totalSpent)}</b>إجمالي</span>
              <span><b className="block text-base text-black">{ago(c.lastOrderAt)}</b>آخر طلب</span>
            </span>
          </button>
        ))}
        {!list.isLoading && rows.length === 0 && <div className="rounded-2xl bg-neutral-50 py-14 text-center text-neutral-500">لا يوجد عملاء مطابقون.</div>}
      </div>
      {open && <Detail id={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
