"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, errorMessage } from "@/lib/api";
import Modal, { Field } from "@/components/Modal";
import Skeleton from "@/components/Skeleton";
import { btn, card, input } from "@/lib/ui";
import type { AdminCategory, UpsertCategory } from "@/lib/types";

const EMPTY: UpsertCategory = { nameAr: "", nameEn: "", slug: "", displayOrder: 10, isActive: true };

export default function AdminCategories() {
  const qc = useQueryClient();
  const [edit, setEdit] = useState<{ id: number | null; v: UpsertCategory } | null>(null);
  const [err, setErr] = useState("");
  const list = useQuery({ queryKey: ["admin", "categories"], queryFn: api.adminCategories, staleTime: 0 });
  const save = useMutation({
    mutationFn: () => api.saveCategory(edit!.id, edit!.v),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "categories"] }); qc.invalidateQueries({ queryKey: ["categories"] }); setEdit(null); setErr(""); },
    onError: (e) => setErr(errorMessage(e)),
  });
  const set = <K extends keyof UpsertCategory>(k: K, v: UpsertCategory[K]) => setEdit((p) => p && { ...p, v: { ...p.v, [k]: v } });
  const open = (c?: AdminCategory) => { setErr(""); setEdit(c ? { id: c.id, v: { nameAr: c.nameAr, nameEn: c.nameEn, slug: c.slug, displayOrder: c.displayOrder, isActive: c.isActive } } : { id: null, v: EMPTY }); };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between"><h1 className="text-3xl font-extrabold">التصنيفات</h1><button className={`${btn} !px-4 !py-2`} onClick={() => open()}>+ تصنيف جديد</button></div>
      {list.isLoading && <Skeleton className="h-40" />}
      {list.isError && <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{errorMessage(list.error)}</p>}
      <div className="space-y-3">
        {list.data?.map((c) => (
          <div key={c.id} className={`${card} flex flex-wrap items-center gap-3 p-4 ${c.isActive ? "" : "opacity-60"}`}>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-neutral-100 text-sm font-bold">{c.displayOrder}</span>
            <div className="min-w-40 flex-1"><b>{c.nameAr}</b><div className="text-xs text-neutral-400" dir="ltr">{c.slug} • {c.productCount} منتج</div></div>
            {!c.isActive && <span className="rounded-full bg-neutral-100 px-3 py-1 text-xs">مخفي</span>}
            <button className="rounded-full px-4 py-1.5 text-sm hover:bg-neutral-100" onClick={() => open(c)}>تعديل</button>
          </div>
        ))}
      </div>
      {edit && (
        <Modal title={edit.id ? "تعديل التصنيف" : "تصنيف جديد"} onClose={() => setEdit(null)}>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); setErr(""); save.mutate(); }}>
            <Field label="الاسم بالعربية *"><input className={input} required value={edit.v.nameAr} onChange={(e) => set("nameAr", e.target.value)} /></Field>
            <Field label="الاسم بالإنجليزية"><input className={input} dir="ltr" value={edit.v.nameEn} onChange={(e) => set("nameEn", e.target.value)} /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="الرابط المختصر (slug) *"><input className={input} dir="ltr" required value={edit.v.slug} onChange={(e) => set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))} /></Field>
              <Field label="ترتيب العرض"><input className={input} type="number" value={edit.v.displayOrder} onChange={(e) => set("displayOrder", Number(e.target.value))} /></Field>
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-[#b509af]" checked={edit.v.isActive} onChange={(e) => set("isActive", e.target.checked)} /> ظاهر في المتجر</label>
            {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{err}</p>}
            <div className="flex justify-end"><button className={btn} disabled={save.isPending}>{save.isPending ? "جارٍ الحفظ…" : "حفظ"}</button></div>
          </form>
        </Modal>
      )}
    </div>
  );
}
