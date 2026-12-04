"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, assetUrl, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import Modal, { Field } from "@/components/Modal";
import SafeImg from "@/components/SafeImg";
import ProductOptionsEditor from "@/components/ProductOptionsEditor";
import Skeleton from "@/components/Skeleton";
import { btn, btnGhost, card, input, money } from "@/lib/ui";
import type { AdminProduct, UpsertProduct } from "@/lib/types";

const EMPTY: UpsertProduct = {
  categoryId: null, titleAr: "", titleEn: null, descriptionAr: null, basePrice: 0,
  minOrderQuantity: 1, stockQuantity: 100, isFeatured: false, isActive: true, imageUrls: [],
};

function ProductForm({ initial, id, onClose }: { initial: UpsertProduct; id: string | null; onClose: () => void }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const cats = useQuery({ queryKey: ["categories"], queryFn: api.categories });
  const [f, setF] = useState<UpsertProduct>(initial);
  const [err, setErr] = useState("");
  const [uploading, setUploading] = useState(false);
  const set = <K extends keyof UpsertProduct>(k: K, v: UpsertProduct[K]) => setF((p) => ({ ...p, [k]: v }));

  const save = useMutation({
    mutationFn: () => api.saveProduct(id, f),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin"] }); qc.invalidateQueries({ queryKey: ["products"] }); onClose(); },
    onError: (e) => setErr(errorMessage(e)),
  });

  async function addImages(files: FileList | null) {
    if (!files) return;
    setUploading(true); setErr("");
    try {
      const urls: string[] = [];
      for (const file of Array.from(files)) {
        const r = await api.upload(file, user!.id);
        urls.push(r.fileUrl.replace(/^https?:\/\/[^/]+/, ""));
      }
      set("imageUrls", [...f.imageUrls, ...urls]);
    } catch (e) { setErr(errorMessage(e)); } finally { setUploading(false); }
  }

  return (
    <Modal title={id ? "تعديل المنتج" : "منتج جديد"} onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); setErr(""); save.mutate(); }}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="الاسم بالعربية *"><input className={input} required value={f.titleAr} onChange={(e) => set("titleAr", e.target.value)} /></Field>
          <Field label="الاسم بالإنجليزية"><input className={input} dir="ltr" value={f.titleEn ?? ""} onChange={(e) => set("titleEn", e.target.value || null)} /></Field>
          <Field label="التصنيف">
            <select className={input} value={f.categoryId ?? ""} onChange={(e) => set("categoryId", e.target.value ? Number(e.target.value) : null)}>
              <option value="">— بدون —</option>
              {cats.data?.map((c) => <option key={c.id} value={c.id}>{c.nameAr}</option>)}
            </select>
          </Field>
          <Field label="السعر (ر.س) *"><input className={input} type="number" min={0} step="0.01" required value={f.basePrice} onChange={(e) => set("basePrice", Number(e.target.value))} /></Field>
          <Field label="أقل كمية للطلب"><input className={input} type="number" min={1} value={f.minOrderQuantity} onChange={(e) => set("minOrderQuantity", Number(e.target.value))} /></Field>
          <Field label="المخزون"><input className={input} type="number" min={0} value={f.stockQuantity} onChange={(e) => set("stockQuantity", Number(e.target.value))} /></Field>
        </div>
        <Field label="الوصف"><textarea className={input} rows={3} value={f.descriptionAr ?? ""} onChange={(e) => set("descriptionAr", e.target.value || null)} /></Field>

        <div>
          <div className="mb-2 text-sm text-neutral-500">الصور (الأولى هي الرئيسية)</div>
          <div className="flex flex-wrap gap-3">
            {f.imageUrls.map((u, i) => (
              <div key={u + i} className="group relative h-20 w-20 overflow-hidden rounded-xl border border-neutral-200">
                <SafeImg src={assetUrl(u)} alt="" className="h-full w-full object-cover" />
                <button type="button" onClick={() => set("imageUrls", f.imageUrls.filter((_, j) => j !== i))}
                  className="absolute inset-0 hidden items-center justify-center bg-black/60 text-xs text-white group-hover:flex">حذف</button>
              </div>
            ))}
            <label className="flex h-20 w-20 cursor-pointer items-center justify-center rounded-xl border-2 border-dashed border-neutral-300 text-2xl text-neutral-400 hover:border-brand-600 hover:text-brand-600">
              {uploading ? "…" : "+"}
              <input type="file" hidden multiple accept=".jpg,.jpeg,.png" disabled={uploading} onChange={(e) => addImages(e.target.files)} />
            </label>
          </div>
        </div>

        {id ? <ProductOptionsEditor productId={id} /> : <p className="rounded-xl bg-neutral-50 p-3 text-xs text-neutral-500">احفظ المنتج أولاً، ثم افتحه من «تعديل» لإضافة خيارات (ألوان، هدايا…).</p>}

        <div className="flex flex-wrap gap-6 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-[#b509af]" checked={f.isFeatured} onChange={(e) => set("isFeatured", e.target.checked)} /> منتج مميز</label>
          <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-[#b509af]" checked={f.isActive} onChange={(e) => set("isActive", e.target.checked)} /> ظاهر في المتجر</label>
        </div>
        {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{err}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className={btnGhost} onClick={onClose}>إلغاء</button>
          <button className={btn} disabled={save.isPending || uploading}>{save.isPending ? "جارٍ الحفظ…" : "حفظ"}</button>
        </div>
      </form>
    </Modal>
  );
}

export default function AdminProducts() {
  const products = useQuery({ queryKey: ["admin", "products"], queryFn: api.adminProducts, staleTime: 0 });
  const [edit, setEdit] = useState<{ id: string | null; data: UpsertProduct } | null>(null);
  const toForm = (p: AdminProduct): UpsertProduct => ({
    categoryId: p.categoryId, titleAr: p.titleAr, titleEn: p.titleEn, descriptionAr: p.descriptionAr, basePrice: p.basePrice,
    minOrderQuantity: p.minOrderQuantity, stockQuantity: p.stockQuantity, isFeatured: p.isFeatured, isActive: p.isActive, imageUrls: p.imageUrls,
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-extrabold">المنتجات</h1>
        <button className={btn} onClick={() => setEdit({ id: null, data: EMPTY })}>+ منتج جديد</button>
      </div>
      {products.isLoading && <Skeleton className="h-48" />}
      {products.isError && <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{errorMessage(products.error)}</p>}
      {products.data?.length === 0 && <div className="rounded-2xl bg-neutral-50 py-14 text-center text-neutral-500">لا توجد منتجات بعد.</div>}
      {products.data?.map((p) => (
        <div key={p.id} className={`${card} flex flex-wrap items-center gap-4 p-4 ${p.isActive ? "" : "opacity-60"}`}>
          <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-neutral-100"><SafeImg src={p.imageUrls[0] ? assetUrl(p.imageUrls[0]) : null} alt="" className="h-full w-full object-cover" /></div>
          <div className="min-w-40 flex-1">
            <div className="font-bold">{p.titleAr}</div>
            <div className="text-xs text-neutral-500">{p.categoryNameAr ?? "بدون تصنيف"} — مخزون {p.stockQuantity}</div>
          </div>
          {p.isFeatured && <span className="rounded-full bg-brand-100 px-3 py-1 text-xs font-semibold text-brand-700">مميز</span>}
          {!p.isActive && <span className="rounded-full bg-neutral-200 px-3 py-1 text-xs">مخفي</span>}
          <div className="w-28 font-extrabold">{money(p.basePrice)}</div>
          <button className={`${btnGhost} !px-4 !py-2`} onClick={() => setEdit({ id: p.id, data: toForm(p) })}>تعديل</button>
        </div>
      ))}
      {edit && <ProductForm id={edit.id} initial={edit.data} onClose={() => setEdit(null)} />}
    </div>
  );
}
