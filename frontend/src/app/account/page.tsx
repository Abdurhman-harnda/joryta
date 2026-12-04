"use client";
import { useI18n } from "@/lib/i18n";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import AddressForm from "@/components/AddressForm";
import Modal from "@/components/Modal";
import Skeleton from "@/components/Skeleton";
import { btn, btnGhost, card } from "@/lib/ui";
import { isStaff } from "@/lib/roles";
import type { Address } from "@/lib/types";

export default function Account() {
  const { t, date } = useI18n();
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const qc = useQueryClient();
  const [edit, setEdit] = useState<Address | "new" | null>(null);
  const addresses = useQuery({ queryKey: ["addresses"], queryFn: api.myAddresses, enabled: !!user, staleTime: 0 });
  const coupons = useQuery({ queryKey: ["coupons", "mine"], queryFn: api.myCoupons, enabled: !!user, staleTime: 0 });
  const refresh = () => qc.invalidateQueries({ queryKey: ["addresses"] });
  const del = useMutation({ mutationFn: (id: string) => api.deleteAddress(id), onSuccess: refresh });
  const def = useMutation({ mutationFn: (id: string) => api.setDefaultAddress(id), onSuccess: refresh });
  useEffect(() => { if (!loading && !user) router.replace("/login?next=/account"); }, [loading, user, router]);

  if (loading || !user) return <Skeleton className="mx-auto h-96 max-w-3xl" />;
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-3xl font-extrabold">{t("حسابي")}</h1>
      <div className={`${card} flex flex-wrap items-center gap-4 p-5`}>
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-100 text-2xl font-black text-brand-700">{user.fullName.trim()[0]}</span>
        <div className="flex-1">
          <div className="text-lg font-bold">{user.fullName}</div>
          <div className="text-sm text-neutral-500" dir="ltr">{user.phoneNumber}{user.email && ` · ${user.email}`}</div>
        </div>
        <div className="flex gap-2">
          <Link href="/orders" className={`${btnGhost} !px-4 !py-2`}>{t("طلباتي")}</Link>
          {isStaff(user) && <Link href="/admin" className={`${btnGhost} !px-4 !py-2`}>{t("لوحة التحكم")}</Link>}
          <button onClick={() => { logout(); router.push("/"); }} className={`${btn} !px-4 !py-2`}>{t("تسجيل الخروج")}</button>
        </div>
      </div>

      {!!coupons.data?.length && (
        <section className="space-y-3">
          <h2 className="text-xl font-bold">{t("خصوماتي 🎁")}</h2>
          {coupons.data.map((k) => (
            <div key={k.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-dashed border-brand-600 bg-brand-50 p-4">
              <div><b className="text-lg tracking-widest" dir="ltr">{k.code}</b><div className="text-xs text-neutral-600">{t("خصم")} {k.discountType === "percent" ? `${k.value}%` : t("{0} ريال", [k.value])}{k.minSubtotal > 0 && t(" للطلبات من {0} ريال", [k.minSubtotal])}{k.expiresAt && t(" — ينتهي {0}", [date(k.expiresAt)])}</div></div>
              <button className={`${btnGhost} !px-4 !py-2`} onClick={() => navigator.clipboard?.writeText(k.code)}>{t("نسخ الكود")}</button>
            </div>
          ))}
        </section>
      )}

      <section className="space-y-3">
        <div className="flex items-center justify-between"><h2 className="text-xl font-bold">{t("عناوين التوصيل")}</h2><button className={`${btn} !px-4 !py-2`} onClick={() => setEdit("new")}>{t("+ عنوان جديد")}</button></div>
        {addresses.isLoading && <Skeleton className="h-24" />}
        {addresses.data?.length === 0 && <div className="rounded-2xl bg-neutral-50 py-10 text-center text-neutral-500">{t("لا توجد عناوين محفوظة.")}</div>}
        {(del.error || def.error) && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{errorMessage(del.error ?? def.error)}</p>}
        {addresses.data?.map((a) => (
          <div key={a.id} className={`${card} flex flex-wrap items-start gap-3 p-4`}>
            <div className="min-w-48 flex-1 text-sm">
              <b>{t(a.city)} — {a.district}</b>{a.isDefault && <span className="ms-2 rounded-full bg-brand-100 px-2 py-0.5 text-xs font-semibold text-brand-700">{t("افتراضي")}</span>}
              <p className="mt-1 text-neutral-600">{a.streetAddress}</p>
              {a.shortAddress && <p className="mt-1 text-xs text-neutral-400" dir="ltr">{a.shortAddress}</p>}
            </div>
            <div className="flex gap-1 text-sm">
              {!a.isDefault && <button className="rounded-full px-3 py-1 hover:bg-neutral-100" onClick={() => def.mutate(a.id)}>{t("جعله افتراضياً")}</button>}
              <button className="rounded-full px-3 py-1 hover:bg-neutral-100" onClick={() => setEdit(a)}>{t("تعديل")}</button>
              <button className="rounded-full px-3 py-1 text-red-600 hover:bg-red-50" onClick={() => confirm(t("حذف هذا العنوان؟")) && del.mutate(a.id)}>{t("حذف")}</button>
            </div>
          </div>
        ))}
      </section>

      {edit && (
        <Modal title={edit === "new" ? t("عنوان جديد") : t("تعديل العنوان")} onClose={() => setEdit(null)}>
          <AddressForm id={edit === "new" ? null : edit.id} initial={edit === "new" ? undefined : { city: edit.city, district: edit.district, streetAddress: edit.streetAddress, shortAddress: edit.shortAddress, isDefault: edit.isDefault }}
            onDone={() => setEdit(null)} onCancel={() => setEdit(null)} />
        </Modal>
      )}
    </div>
  );
}
