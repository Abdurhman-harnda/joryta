"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, errorMessage } from "@/lib/api";
import Modal, { Field } from "@/components/Modal";
import Skeleton from "@/components/Skeleton";
import { btn, btnGhost, card, input, money } from "@/lib/ui";
import type { Coupon, UpsertCoupon } from "@/lib/types";

const EMPTY: UpsertCoupon = { code: "", discountType: "percent", value: 10, minSubtotal: 0, maxUses: null, userId: null, expiresAt: null, isActive: true, note: "" };
const toLocal = (iso: string | null) => (iso ? new Date(iso).toISOString().slice(0, 10) : "");

function state(c: Coupon) {
  if (!c.isActive) return { l: "موقوف", c: "bg-neutral-100 text-neutral-500" };
  if (c.expiresAt && new Date(c.expiresAt) < new Date()) return { l: "منتهي", c: "bg-neutral-100 text-neutral-500" };
  if (c.maxUses != null && c.usedCount >= c.maxUses) return { l: "استُهلك", c: "bg-neutral-100 text-neutral-500" };
  return { l: "فعّال", c: "bg-brand-100 text-brand-700" };
}

export default function AdminCoupons() {
  const qc = useQueryClient();
  const [edit, setEdit] = useState<{ id: string | null; v: UpsertCoupon } | null>(null);
  const [err, setErr] = useState("");
  const list = useQuery({ queryKey: ["admin", "coupons"], queryFn: api.adminCoupons, staleTime: 0 });
  const save = useMutation({
    mutationFn: () => api.saveCoupon(edit!.id, { ...edit!.v, expiresAt: edit!.v.expiresAt ? new Date(edit!.v.expiresAt + "T23:59:59").toISOString() : null }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "coupons"] }); setEdit(null); setErr(""); },
    onError: (e) => setErr(errorMessage(e)),
  });
  const set = <K extends keyof UpsertCoupon>(k: K, v: UpsertCoupon[K]) => setEdit((p) => p && { ...p, v: { ...p.v, [k]: v } });
  const open = (c?: Coupon) => {
    setErr("");
    setEdit(c ? { id: c.id, v: { code: c.code, discountType: c.discountType, value: c.value, minSubtotal: c.minSubtotal, maxUses: c.maxUses, userId: c.userId, expiresAt: c.expiresAt, isActive: c.isActive, note: c.note } } : { id: null, v: EMPTY });
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between"><h1 className="text-3xl font-extrabold">أكواد الخصم</h1><button className={`${btn} !px-4 !py-2`} onClick={() => open()}>+ كود جديد</button></div>
      <p className="text-sm text-neutral-500">الكود العام يستخدمه أي عميل مرة واحدة. لإعطاء عميل معيّن خصماً خاصاً افتح صفحته من «العملاء» واضغط «امنح خصم».</p>
      {list.isLoading && <Skeleton className="h-40" />}
      {list.isError && <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{errorMessage(list.error)}</p>}
      <div className="space-y-3">
        {list.data?.map((c) => { const st = state(c); return (
          <div key={c.id} className={`${card} flex flex-wrap items-center gap-3 p-4`}>
            <div className="min-w-40 flex-1">
              <b className="text-lg tracking-wider" dir="ltr">{c.code}</b>
              <div className="text-xs text-neutral-500">
                {c.discountType === "percent" ? `${c.value}%` : money(c.value)}
                {c.minSubtotal > 0 && ` • من ${money(c.minSubtotal)}`}
                {` • استُخدم ${c.usedCount}${c.maxUses ? ` من ${c.maxUses}` : ""}`}
                {c.expiresAt && ` • ينتهي ${new Date(c.expiresAt).toLocaleDateString("ar-SA")}`}
              </div>
              {c.userId && <div className="text-xs font-semibold text-brand-700">خاص بـ {c.customerName} <span dir="ltr">{c.customerPhone}</span></div>}
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${st.c}`}>{st.l}</span>
            <button className="rounded-full px-4 py-1.5 text-sm hover:bg-neutral-100" onClick={() => open(c)}>تعديل</button>
          </div>); })}
        {list.data?.length === 0 && <div className="rounded-2xl bg-neutral-50 py-12 text-center text-neutral-500">لا توجد أكواد بعد.</div>}
      </div>
      {edit && (
        <Modal title={edit.id ? "تعديل الكود" : "كود جديد"} onClose={() => setEdit(null)}>
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
            <Field label="الكود (إنجليزي)"><input className={`${input} uppercase`} dir="ltr" value={edit.v.code} onChange={(e) => set("code", e.target.value)} required /></Field>
            <Field label="النوع"><select className={input} value={edit.v.discountType} onChange={(e) => set("discountType", e.target.value as "percent" | "fixed")}><option value="percent">نسبة %</option><option value="fixed">مبلغ ثابت</option></select></Field>
            <Field label="القيمة"><input className={input} type="number" min={1} step="0.5" value={edit.v.value} onChange={(e) => set("value", +e.target.value)} required /></Field>
            <Field label="أقل مبلغ للطلب"><input className={input} type="number" min={0} value={edit.v.minSubtotal} onChange={(e) => set("minSubtotal", +e.target.value)} /></Field>
            <Field label="أقصى عدد استخدامات (فارغ = بدون حد)"><input className={input} type="number" min={1} value={edit.v.maxUses ?? ""} onChange={(e) => set("maxUses", e.target.value ? +e.target.value : null)} /></Field>
            <Field label="ينتهي في (اختياري)"><input className={input} type="date" value={toLocal(edit.v.expiresAt)} onChange={(e) => set("expiresAt", e.target.value || null)} /></Field>
            <div className="sm:col-span-2"><Field label="ملاحظة داخلية"><input className={input} value={edit.v.note ?? ""} onChange={(e) => set("note", e.target.value)} maxLength={200} /></Field></div>
            <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={edit.v.isActive} onChange={(e) => set("isActive", e.target.checked)} /> فعّال</label>
            {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 sm:col-span-2">{err}</p>}
            <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" className={btnGhost} onClick={() => setEdit(null)}>إلغاء</button><button className={btn} disabled={save.isPending}>{save.isPending ? "جارٍ الحفظ…" : "حفظ"}</button></div>
          </form>
        </Modal>
      )}
    </div>
  );
}
