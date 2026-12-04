"use client";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, assetUrl, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import SafeImg from "./SafeImg";
import Skeleton from "./Skeleton";
import { btn, btnGhost, input } from "@/lib/ui";
import type { ProductOptionInput } from "@/lib/types";

interface Opt { label: string; price: number; img: string | null; isDefault: boolean; isActive: boolean }
interface Grp { key: string; label: string; type: "single" | "multi"; required: boolean; options: Opt[] }

const rid = () => "g" + Math.random().toString(36).slice(2, 7);

/** Admin: define the choices a customer sees on a product page (colour, wrap, gifts…). */
export default function ProductOptionsEditor({ productId }: { productId: string }) {
  const { user } = useAuth();
  const q = useQuery({ queryKey: ["admin", "product-options", productId], queryFn: () => api.adminProductOptions(productId), staleTime: 0 });
  const [groups, setGroups] = useState<Grp[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);

  useEffect(() => {
    if (!q.data) return;
    const m = new Map<string, Grp>();
    q.data.forEach((o) => {
      const g = m.get(o.groupKey) ?? { key: o.groupKey, label: o.groupLabelAr, type: o.selectionType, required: o.isRequired, options: [] };
      g.options.push({ label: o.labelAr, price: o.priceModifier, img: o.imageUrl, isDefault: o.isDefault, isActive: o.isActive });
      m.set(o.groupKey, g);
    });
    setGroups([...m.values()]);
  }, [q.data]);

  if (q.isLoading || !groups) return <Skeleton className="h-24" />;

  const setG = (i: number, p: Partial<Grp>) => setGroups((gs) => gs!.map((g, j) => (j === i ? { ...g, ...p } : g)));
  const setO = (i: number, k: number, p: Partial<Opt>) => setGroups((gs) => gs!.map((g, j) => (j === i ? { ...g, options: g.options.map((o, n) => (n === k ? { ...o, ...p } : o)) } : g)));

  async function upload(i: number, k: number, f?: File) {
    if (!f) return;
    try { const r = await api.upload(f, user!.id); setO(i, k, { img: r.fileUrl.replace(/^https?:\/\/[^/]+/, "") }); }
    catch (e) { setMsg({ ok: false, t: errorMessage(e) }); }
  }

  async function save() {
    setBusy(true); setMsg(null);
    const flat: ProductOptionInput[] = [];
    groups!.forEach((g) => g.options.forEach((o) => {
      if (!o.label.trim() || !g.label.trim()) return;
      flat.push({ groupKey: g.key, groupLabelAr: g.label.trim(), selectionType: g.type, isRequired: g.required, labelAr: o.label.trim(),
        priceModifier: o.price, imageUrl: o.img, isDefault: o.isDefault, displayOrder: flat.length, isActive: o.isActive });
    }));
    try { await api.saveProductOptions(productId, flat); setMsg({ ok: true, t: "تم حفظ الخيارات ✓" }); q.refetch(); }
    catch (e) { setMsg({ ok: false, t: errorMessage(e) }); }
    finally { setBusy(false); }
  }

  const small = `${input} !py-2`;
  return (
    <div className="space-y-4 rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
      <div>
        <div className="font-bold">خيارات المنتج (يختارها العميل بالصور)</div>
        <p className="text-xs text-neutral-500">مثال: «لون الصندوق» (اختيار واحد، مطلوب) و«أضف هدايا» (أكثر من اختيار). سعر الخيار يُضاف على سعر المنتج لكل قطعة. الخيار «الافتراضي» يُحدَّد تلقائياً.</p>
      </div>
      {groups.map((g, i) => (
        <div key={g.key} className="space-y-3 rounded-xl bg-white p-3 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <input className={`${small} min-w-40 flex-1`} placeholder="اسم المجموعة (مثال: لون الصندوق)" value={g.label} onChange={(e) => setG(i, { label: e.target.value })} />
            <select className={`${small} !w-auto`} value={g.type} onChange={(e) => setG(i, { type: e.target.value as "single" | "multi" })}>
              <option value="single">اختيار واحد</option><option value="multi">أكثر من اختيار</option>
            </select>
            <label className="flex items-center gap-1 text-xs"><input type="checkbox" className="accent-[#b509af]" checked={g.required} onChange={(e) => setG(i, { required: e.target.checked })} /> مطلوب</label>
            <button type="button" className="rounded-full px-3 py-1 text-xs text-red-600 hover:bg-red-50" onClick={() => confirm("حذف المجموعة بكل خياراتها؟") && setGroups((gs) => gs!.filter((_, j) => j !== i))}>حذف المجموعة</button>
          </div>
          {g.options.map((o, k) => (
            <div key={k} className={`flex flex-wrap items-center gap-2 ${o.isActive ? "" : "opacity-50"}`}>
              <label className="flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-dashed border-neutral-300 text-neutral-400 hover:border-brand-600">
                {o.img ? <SafeImg src={assetUrl(o.img)} alt="" className="h-full w-full object-cover" /> : "＋"}
                <input type="file" hidden accept=".jpg,.jpeg,.png" onChange={(e) => upload(i, k, e.target.files?.[0])} />
              </label>
              <input className={`${small} min-w-32 flex-1`} placeholder="اسم الخيار" value={o.label} onChange={(e) => setO(i, k, { label: e.target.value })} />
              <input className={`${small} !w-24`} type="number" step="0.25" placeholder="+السعر" value={o.price} onChange={(e) => setO(i, k, { price: Number(e.target.value) })} />
              <label className="flex items-center gap-1 text-xs"><input type="checkbox" className="accent-[#b509af]" checked={o.isDefault} onChange={(e) => setO(i, k, { isDefault: e.target.checked })} /> افتراضي</label>
              <label className="flex items-center gap-1 text-xs"><input type="checkbox" className="accent-[#b509af]" checked={o.isActive} onChange={(e) => setO(i, k, { isActive: e.target.checked })} /> ظاهر</label>
              <button type="button" className="px-2 text-red-600" aria-label="حذف" onClick={() => setG(i, { options: g.options.filter((_, n) => n !== k) })}>✕</button>
            </div>
          ))}
          <button type="button" className="text-sm font-bold text-brand-600" onClick={() => setG(i, { options: [...g.options, { label: "", price: 0, img: null, isDefault: false, isActive: true }] })}>+ خيار</button>
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={`${btnGhost} !px-4 !py-2`} onClick={() => setGroups((gs) => [...gs!, { key: rid(), label: "", type: "single", required: false, options: [{ label: "", price: 0, img: null, isDefault: false, isActive: true }] }])}>+ مجموعة جديدة</button>
        <button type="button" className={`${btn} !px-4 !py-2`} disabled={busy} onClick={save}>{busy ? "جارٍ الحفظ…" : "حفظ الخيارات"}</button>
        {msg && <span className={`text-sm ${msg.ok ? "text-brand-700" : "text-red-600"}`}>{msg.t}</span>}
      </div>
    </div>
  );
}
