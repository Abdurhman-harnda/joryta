"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, assetUrl, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import SafeImg from "@/components/SafeImg";
import Modal, { Field } from "@/components/Modal";
import Skeleton from "@/components/Skeleton";
import { GROUP_AR, btn, btnGhost, card, input, money } from "@/lib/ui";
import type { AdminService, OptionInput, ServiceOption, UpsertService } from "@/lib/types";

const EMPTY: UpsertService = { serviceNameAr: "", serviceSlug: "", descriptionAr: null, basePrice: 0, requiresFileUpload: true, maxFileSizeMb: 50, isActive: true };
const EMPTY_OPT: OptionInput = { optionGroup: "", optionLabelAr: "", priceModifier: 0, isDefault: false };

function ServiceForm({ id, initial, onClose }: { id: number | null; initial: UpsertService; onClose: () => void }) {
  const qc = useQueryClient();
  const [f, setF] = useState(initial);
  const [err, setErr] = useState("");
  const set = <K extends keyof UpsertService>(k: K, v: UpsertService[K]) => setF((p) => ({ ...p, [k]: v }));
  const save = useMutation({
    mutationFn: () => api.saveService(id, f),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin"] }); qc.invalidateQueries({ queryKey: ["services"] }); onClose(); },
    onError: (e) => setErr(errorMessage(e)),
  });
  return (
    <Modal title={id ? "تعديل الخدمة" : "خدمة جديدة"} onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); setErr(""); save.mutate(); }}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="اسم الخدمة *"><input className={input} required value={f.serviceNameAr} onChange={(e) => set("serviceNameAr", e.target.value)} /></Field>
          <Field label="الرابط المختصر (slug) *"><input className={input} dir="ltr" required pattern="[a-z0-9\-]+" title="أحرف إنجليزية صغيرة وأرقام وشرطات" value={f.serviceSlug} onChange={(e) => set("serviceSlug", e.target.value)} /></Field>
          <Field label="السعر الأساسي (ر.س) *"><input className={input} type="number" min={0} step="0.01" required value={f.basePrice} onChange={(e) => set("basePrice", Number(e.target.value))} /></Field>
          <Field label="أقصى حجم ملف (ميغابايت)"><input className={input} type="number" min={1} max={50} value={f.maxFileSizeMb} onChange={(e) => set("maxFileSizeMb", Number(e.target.value))} /></Field>
        </div>
        <Field label="الوصف"><textarea className={input} rows={3} value={f.descriptionAr ?? ""} onChange={(e) => set("descriptionAr", e.target.value || null)} /></Field>
        <div className="flex flex-wrap gap-6 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-[#b509af]" checked={f.requiresFileUpload} onChange={(e) => set("requiresFileUpload", e.target.checked)} /> يتطلب رفع ملف</label>
          <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-[#b509af]" checked={f.isActive} onChange={(e) => set("isActive", e.target.checked)} /> ظاهرة في المتجر</label>
        </div>
        {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{err}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className={btnGhost} onClick={onClose}>إلغاء</button>
          <button className={btn} disabled={save.isPending}>{save.isPending ? "جارٍ الحفظ…" : "حفظ"}</button>
        </div>
      </form>
    </Modal>
  );
}

function OptionPhoto({ optionId }: { optionId: number }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const imgs = useQuery({ queryKey: ["option-images"], queryFn: api.optionImages, staleTime: 10_000 });
  const cur = imgs.data?.find((x) => x.optionId === optionId)?.imageUrl;
  const [busy, setBusy] = useState(false);
  async function pick(f?: File) {
    if (!f) return;
    setBusy(true);
    try { const r = await api.upload(f, user!.id); await api.setOptionImage(optionId, r.fileUrl.replace(/^https?:\/\/[^/]+/, "")); qc.invalidateQueries({ queryKey: ["option-images"] }); }
    finally { setBusy(false); }
  }
  return (
    <div className="flex items-center gap-1">
      <label title="صورة الخيار" className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-dashed border-neutral-300 text-neutral-400 hover:border-brand-600">
        {cur ? <SafeImg src={assetUrl(cur)} alt="" className="h-full w-full object-cover" /> : busy ? "…" : "📷"}
        <input type="file" hidden accept=".jpg,.jpeg,.png" onChange={(e) => pick(e.target.files?.[0])} />
      </label>
      {cur && <button className="text-xs text-red-600" onClick={() => api.setOptionImage(optionId, null).then(() => qc.invalidateQueries({ queryKey: ["option-images"] }))}>✕</button>}
    </div>
  );
}

function OptionRow({ opt, serviceId, onChanged }: { opt: ServiceOption | null; serviceId: number; onChanged: () => void }) {
  const [f, setF] = useState<OptionInput>(opt ? { optionGroup: opt.optionGroup, optionLabelAr: opt.optionLabelAr, priceModifier: opt.priceModifier, isDefault: opt.isDefault } : EMPTY_OPT);
  const [err, setErr] = useState("");
  const set = <K extends keyof OptionInput>(k: K, v: OptionInput[K]) => setF((p) => ({ ...p, [k]: v }));
  const dirty = !opt || JSON.stringify(f) !== JSON.stringify({ optionGroup: opt.optionGroup, optionLabelAr: opt.optionLabelAr, priceModifier: opt.priceModifier, isDefault: opt.isDefault });
  const run = (fn: () => Promise<unknown>, after?: () => void) => fn().then(() => { setErr(""); after?.(); onChanged(); }).catch((e) => setErr(errorMessage(e)));
  const small = `${input} !py-2`;
  return (
    <div className="space-y-1">
      <div className="grid grid-cols-2 items-center gap-2 sm:grid-cols-[auto_1fr_1.4fr_7rem_auto_auto]">
        {opt ? <OptionPhoto optionId={opt.id} /> : <span />}
        <input className={small} placeholder="المجموعة (paper_type)" dir="ltr" list="groups" value={f.optionGroup} onChange={(e) => set("optionGroup", e.target.value)} />
        <input className={small} placeholder="اسم الخيار" value={f.optionLabelAr} onChange={(e) => set("optionLabelAr", e.target.value)} />
        <input className={small} type="number" step="0.01" placeholder="+/- السعر" value={f.priceModifier} onChange={(e) => set("priceModifier", Number(e.target.value))} />
        <label className="flex items-center gap-1 text-xs"><input type="checkbox" className="accent-[#b509af]" checked={f.isDefault} onChange={(e) => set("isDefault", e.target.checked)} /> افتراضي</label>
        <div className="flex gap-1">
          {dirty && <button className={`${btn} !px-3 !py-2`} disabled={!f.optionGroup || !f.optionLabelAr}
            onClick={() => run(() => (opt ? api.updateOption(opt.id, f) : api.addOption(serviceId, f)), () => !opt && setF(EMPTY_OPT))}>{opt ? "حفظ" : "إضافة"}</button>}
          {opt && <button className="rounded-full px-3 text-sm text-red-600 hover:bg-red-50" onClick={() => confirm("حذف هذا الخيار؟") && run(() => api.deleteOption(opt.id))}>حذف</button>}
        </div>
      </div>
      {err && <p className="text-xs text-red-600">{err}</p>}
    </div>
  );
}

export default function AdminServices() {
  const qc = useQueryClient();
  const services = useQuery({ queryKey: ["admin", "services"], queryFn: api.adminServices, staleTime: 0 });
  const [edit, setEdit] = useState<{ id: number | null; data: UpsertService } | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const changed = () => { qc.invalidateQueries({ queryKey: ["admin"] }); qc.invalidateQueries({ queryKey: ["services"] }); qc.invalidateQueries({ queryKey: ["service"] }); };
  const toForm = (s: AdminService): UpsertService => ({ serviceNameAr: s.serviceNameAr, serviceSlug: s.serviceSlug, descriptionAr: s.descriptionAr, basePrice: s.basePrice, requiresFileUpload: s.requiresFileUpload, maxFileSizeMb: s.maxFileSizeMb, isActive: s.isActive });

  return (
    <div className="space-y-5">
      <datalist id="groups">{Object.keys(GROUP_AR).map((g) => <option key={g} value={g}>{GROUP_AR[g]}</option>)}</datalist>
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-extrabold">خدمات الطباعة</h1>
        <button className={btn} onClick={() => setEdit({ id: null, data: EMPTY })}>+ خدمة جديدة</button>
      </div>
      {services.isLoading && <Skeleton className="h-48" />}
      {services.isError && <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{errorMessage(services.error)}</p>}
      {services.data?.map((s) => (
        <div key={s.id} className={`${card} ${s.isActive ? "" : "opacity-60"}`}>
          <div className="flex flex-wrap items-center gap-3 p-4">
            <div className="min-w-40 flex-1">
              <div className="font-bold">{s.serviceNameAr}</div>
              <div className="text-xs text-neutral-500" dir="ltr">/{s.serviceSlug}</div>
            </div>
            {!s.isActive && <span className="rounded-full bg-neutral-200 px-3 py-1 text-xs">مخفية</span>}
            <div className="font-extrabold">{money(s.basePrice)}</div>
            <button className={`${btnGhost} !px-4 !py-2`} onClick={() => setOpen(open === s.id ? null : s.id)}>الخيارات ({s.options.length})</button>
            <button className={`${btnGhost} !px-4 !py-2`} onClick={() => setEdit({ id: s.id, data: toForm(s) })}>تعديل</button>
          </div>
          {open === s.id && (
            <div className="space-y-3 border-t border-neutral-100 p-4">
              {s.options.map((o) => <OptionRow key={o.id + o.optionLabelAr + o.priceModifier} opt={o} serviceId={s.id} onChanged={changed} />)}
              <div className="border-t border-dashed pt-3"><div className="mb-2 text-xs font-bold text-brand-600">خيار جديد</div><OptionRow opt={null} serviceId={s.id} onChanged={changed} /></div>
            </div>
          )}
        </div>
      ))}
      {edit && <ServiceForm id={edit.id} initial={edit.data} onClose={() => setEdit(null)} />}
    </div>
  );
}
