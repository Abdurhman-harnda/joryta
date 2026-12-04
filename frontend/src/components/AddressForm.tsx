"use client";
import { useI18n } from "@/lib/i18n";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, errorMessage } from "@/lib/api";
import { Field } from "./Modal";
import { btn, btnGhost, input } from "@/lib/ui";
import type { Address, UpsertAddress } from "@/lib/types";

const CITIES = ["الرياض", "جدة", "مكة المكرمة", "المدينة المنورة", "الدمام", "الخبر", "الظهران", "الأحساء", "الجبيل", "القطيف", "الطائف", "تبوك", "بريدة", "عنيزة", "حائل", "أبها", "خميس مشيط", "نجران", "جازان", "ينبع", "الباحة", "عرعر", "سكاكا", "حفر الباطن"];

export default function AddressForm({ initial, id = null, onDone, onCancel }: { initial?: UpsertAddress; id?: string | null; onDone: (a: Address) => void; onCancel?: () => void }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [f, setF] = useState<UpsertAddress>(initial ?? { city: "تبوك", district: "", streetAddress: "", shortAddress: null, isDefault: false });
  const [err, setErr] = useState("");
  const set = <K extends keyof UpsertAddress>(k: K, v: UpsertAddress[K]) => setF((p) => ({ ...p, [k]: v }));
  const save = useMutation({
    mutationFn: () => api.saveAddress(id, { ...f, shortAddress: f.shortAddress?.trim() || null }),
    onSuccess: (a) => { qc.invalidateQueries({ queryKey: ["addresses"] }); onDone(a); },
    onError: (e) => setErr(errorMessage(e)),
  });
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); setErr(""); save.mutate(); }}>
      <datalist id="cities">{CITIES.map((c) => <option key={c} value={c} />)}</datalist>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("المدينة *")}><input className={input} list="cities" required value={f.city} onChange={(e) => set("city", e.target.value)} /></Field>
        <Field label={t("الحي *")}><input className={input} required value={f.district} onChange={(e) => set("district", e.target.value)} /></Field>
      </div>
      <Field label={t("الشارع / وصف العنوان *")}><textarea className={input} rows={2} required value={f.streetAddress} onChange={(e) => set("streetAddress", e.target.value)} placeholder={t("اسم الشارع، رقم المبنى، أقرب معلم")} /></Field>
      <Field label={t("العنوان الوطني المختصر (اختياري)")}>
        <input className={input} dir="ltr" maxLength={8} placeholder="RRRD2929" value={f.shortAddress ?? ""} onChange={(e) => set("shortAddress", e.target.value.toUpperCase())} />
      </Field>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-[#b509af]" checked={f.isDefault} onChange={(e) => set("isDefault", e.target.checked)} /> {t("اجعله العنوان الافتراضي")}</label>
      {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{err}</p>}
      <div className="flex justify-end gap-2">
        {onCancel && <button type="button" className={btnGhost} onClick={onCancel}>{t("إلغاء")}</button>}
        <button className={btn} disabled={save.isPending}>{save.isPending ? t("جارٍ الحفظ…") : t("حفظ العنوان")}</button>
      </div>
    </form>
  );
}
