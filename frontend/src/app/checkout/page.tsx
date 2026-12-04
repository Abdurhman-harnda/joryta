"use client";
import { useI18n } from "@/lib/i18n";
import { useCurrency } from "@/lib/currency";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import AddressForm from "@/components/AddressForm";
import Icon from "@/components/Icons";
import Skeleton from "@/components/Skeleton";
import { btn, btnAccent, btnGhost, card, input } from "@/lib/ui";
import { FREE_SHIPPING_THRESHOLD, SHIPPING_FEE } from "@/lib/types";

const PAYMENTS = [
  { v: "cod", t: "الدفع عند الاستلام", d: "ادفع نقداً أو بالبطاقة عند وصول الطلب", on: true },
  { v: "bank_transfer", t: "تحويل بنكي", d: "نتواصل معك لإرسال بيانات الحساب وتأكيد التحويل", on: true },
  { v: "mada", t: "مدى / بطاقة ائتمانية", d: "قريباً", on: false },
];
const STEPS = ["العنوان", "الدفع", "المراجعة"];

export default function Checkout() {
  const { t, tx } = useI18n();
  const { money } = useCurrency();
  const { user, loading } = useAuth();
  const { lines, ready, subtotal, clear } = useCart();
  const router = useRouter();
  const qc = useQueryClient();
  const placed = useRef(false);
  const [step, setStep] = useState(0);
  const [addressId, setAddressId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [payment, setPayment] = useState("cod");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [codeInput, setCodeInput] = useState("");
  const [coupon, setCoupon] = useState<{ code: string; discount: number } | null>(null);
  const [codeMsg, setCodeMsg] = useState("");
  const [codeBusy, setCodeBusy] = useState(false);
  const discount = coupon ? Math.min(coupon.discount, subtotal) : 0;
  const shipping = lines.length === 0 || subtotal - discount >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
  const total = subtotal - discount + shipping;
  const addresses = useQuery({ queryKey: ["addresses"], queryFn: api.myAddresses, enabled: !!user, staleTime: 0 });

  useEffect(() => { if (!loading && !user) router.replace("/login?next=/checkout"); }, [loading, user, router]);
  useEffect(() => { if (ready && lines.length === 0 && !placed.current) router.replace("/cart"); }, [ready, lines.length, router]);
  useEffect(() => {
    if (addresses.data && !addressId) setAddressId((addresses.data.find((a) => a.isDefault) ?? addresses.data[0])?.id ?? null);
    if (addresses.data?.length === 0) setAdding(true);
  }, [addresses.data, addressId]);

  const address = addresses.data?.find((a) => a.id === addressId);

  async function applyCode() {
    if (!codeInput.trim()) return;
    setCodeBusy(true); setCodeMsg("");
    try {
      const r = await api.validateCoupon(codeInput.trim(), subtotal);
      if (r.valid) setCoupon({ code: codeInput.trim().toUpperCase(), discount: r.discount });
      else { setCoupon(null); setCodeMsg(r.message ?? t("الكود غير صحيح.")); }
    } catch (e) { setCodeMsg(errorMessage(e)); } finally { setCodeBusy(false); }
  }

  async function place() {
    if (!addressId) return;
    setBusy(true); setError("");
    try {
      const res = await api.createOrder({
        addressId, paymentMethod: payment, couponCode: coupon?.code ?? null,
        standardItems: lines.flatMap((l) => (l.kind === "std" ? [{ productId: l.productId, quantity: l.quantity, customNotes: l.note?.trim() || null, optionIds: l.optionIds ?? [] }] : [])),
        customItems: lines.flatMap((l) => l.kind === "custom"
          ? [{ serviceId: l.serviceId, uploadedFileUrl: l.uploadedFileUrl, selectedOptionIds: l.selectedOptionIds, quantity: l.quantity, notes: l.notes?.trim() || null }] : []),
      });
      placed.current = true;
      clear();
      qc.invalidateQueries({ queryKey: ["orders"] });
      router.push(`/orders/${res.orderId}?placed=1`);
    } catch (e) { setError(errorMessage(e)); setBusy(false); }
  }

  if (loading || !user || !ready) return <Skeleton className="h-96" />;

  const radio = (on: boolean) => `${card} flex w-full items-start gap-3 p-4 text-start transition ${on ? "!border-brand-600 bg-brand-50/50 ring-2 ring-brand-600/20" : "hover:border-neutral-400"}`;
  const dot = (on: boolean) => <span className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${on ? "border-brand-600 bg-brand-600 text-white" : "border-neutral-300"}`}>{on && <Icon name="check" className="h-3 w-3" />}</span>;

  return (
    <div>
      <h1 className="mb-6 text-3xl font-extrabold">{t("إتمام الطلب")}</h1>
      <ol className="mb-8 flex items-center gap-2">
        {STEPS.map((s, i) => (
          <li key={s} className="flex flex-1 items-center gap-2">
            <button disabled={i > step} onClick={() => setStep(i)} className="flex items-center gap-2">
              <span className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold transition ${i < step ? "bg-brand-600 text-white" : i === step ? "bg-black text-white ring-4 ring-brand-100" : "bg-neutral-100 text-neutral-400"}`}>
                {i < step ? <Icon name="check" className="h-4 w-4" /> : i + 1}
              </span>
              <span className={`hidden text-sm sm:block ${i === step ? "font-bold" : "text-neutral-500"}`}>{t(s)}</span>
            </button>
            {i < STEPS.length - 1 && <span className={`h-0.5 flex-1 ${i < step ? "bg-brand-600" : "bg-neutral-200"}`} />}
          </li>
        ))}
      </ol>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {step === 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-bold">{t("عنوان التوصيل")}</h2>
              {addresses.isLoading && <Skeleton className="h-24" />}
              {addresses.data?.map((a) => (
                <button key={a.id} className={radio(addressId === a.id)} onClick={() => { setAddressId(a.id); setAdding(false); }}>
                  {dot(addressId === a.id)}
                  <span className="flex-1">
                    <b>{t(a.city)} — {a.district}</b>{a.isDefault && <span className="ms-2 rounded-full bg-neutral-100 px-2 py-0.5 text-xs">{t("افتراضي")}</span>}
                    <span className="mt-1 block text-sm text-neutral-600">{a.streetAddress}</span>
                    {a.shortAddress && <span className="mt-1 block text-xs text-neutral-400" dir="ltr">{a.shortAddress}</span>}
                  </span>
                </button>
              ))}
              {address?.city.trim() === "تبوك" && !adding && (
                <div className="flex items-center gap-3 rounded-xl bg-neutral-50 p-4 text-sm"><Icon name="truck" className="h-5 w-5 text-brand-600" /> {t("التوصيل داخل تبوك في نفس اليوم للطلبات الجاهزة.")}</div>
              )}
              {adding ? (
                <div className={`${card} p-5`}>
                  <h3 className="mb-4 font-bold">{t("عنوان جديد")}</h3>
                  <AddressForm onDone={(a) => { setAddressId(a.id); setAdding(false); }} onCancel={addresses.data?.length ? () => setAdding(false) : undefined} />
                </div>
              ) : (
                <button className="text-sm font-bold text-brand-600" onClick={() => setAdding(true)}>{t("+ إضافة عنوان جديد")}</button>
              )}
              <div className="flex justify-end pt-2"><button className={btn} disabled={!addressId} onClick={() => setStep(1)}>{t("التالي: الدفع")}</button></div>
            </section>
          )}

          {step === 1 && (
            <section className="space-y-3">
              <h2 className="text-lg font-bold">{t("طريقة الدفع")}</h2>
              {PAYMENTS.map((p) => (
                <button key={p.v} disabled={!p.on} className={`${radio(payment === p.v)} ${p.on ? "" : "cursor-not-allowed opacity-50"}`} onClick={() => setPayment(p.v)}>
                  {dot(payment === p.v)}
                  <span><b>{t(p.t)}</b><span className="mt-0.5 block text-sm text-neutral-500">{t(p.d)}</span></span>
                </button>
              ))}
              <div className="flex justify-between pt-2"><button className={btnGhost} onClick={() => setStep(0)}>{t("السابق")}</button><button className={btn} onClick={() => setStep(2)}>{t("التالي: المراجعة")}</button></div>
            </section>
          )}

          {step === 2 && (
            <section className="space-y-4">
              <h2 className="text-lg font-bold">{t("مراجعة الطلب")}</h2>
              <div className={`${card} space-y-1 p-4 text-sm`}>
                <div className="flex justify-between"><b>{t("عنوان التوصيل")}</b><button className="text-brand-600" onClick={() => setStep(0)}>{t("تعديل")}</button></div>
                <div className="text-neutral-600">{address?.city && t(address.city)} — {address?.district} — {address?.streetAddress}{address?.shortAddress && ` (${address.shortAddress})`}</div>
              </div>
              <div className={`${card} space-y-1 p-4 text-sm`}>
                <div className="flex justify-between"><b>{t("طريقة الدفع")}</b><button className="text-brand-600" onClick={() => setStep(1)}>{t("تعديل")}</button></div>
                <div className="text-neutral-600">{t(PAYMENTS.find((p) => p.v === payment)?.t ?? "")}</div>
              </div>
              {lines.some((l) => l.kind === "custom") && (
                <div className="rounded-xl bg-brand-50 p-4 text-sm text-brand-800"><Icon name="eye" className="me-2 inline h-4 w-4" />{t("قد نرسل لك معاينة رقمية قبل الطباعة عند الحاجة، وتبدأ الطباعة بعد اعتمادك لها.")}</div>
              )}
              {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
              <div className="flex justify-between pt-2">
                <button className={btnGhost} onClick={() => setStep(1)} disabled={busy}>{t("السابق")}</button>
                <button className={btnAccent} onClick={place} disabled={busy}>{busy ? t("جارٍ تأكيد الطلب…") : t("تأكيد الطلب — {0}", [money(total)])}</button>
              </div>
            </section>
          )}
        </div>

        <aside className={`${card} h-fit space-y-4 p-6 lg:sticky lg:top-24`}>
          <div className="flex items-center justify-between"><h2 className="font-bold">{t("طلبك")}</h2><Link href="/cart" className="text-sm text-brand-600">{t("تعديل")}</Link></div>
          <ul className="space-y-3 text-sm">
            {lines.map((l) => (
              <li key={l.key} className="flex justify-between gap-3">
                <span className="min-w-0"><span className="block truncate font-medium">{tx(l.title, l.kind === "std" ? l.titleEn : null)}</span><span className="text-xs text-neutral-500">× {l.quantity}{l.kind === "custom" && ` — ${l.optionLabels.join(" • ")}`}{l.kind === "std" && l.optionLabels?.length ? ` — ${l.optionLabels.join(" • ")}` : ""}{l.kind === "std" && l.note ? ` — ${l.note}` : ""}{l.kind === "custom" && l.notes ? ` — ${l.notes}` : ""}</span></span>
                <b className="shrink-0">{money(l.unitPrice * l.quantity)}</b>
              </li>
            ))}
          </ul>
          <div className="space-y-2 border-t border-neutral-100 pt-4">
            {coupon ? (
              <div className="flex items-center justify-between rounded-xl bg-brand-50 px-3 py-2 text-sm font-semibold text-brand-700">
                <span>{t("✓ تم تطبيق الكود")} {coupon.code}</span>
                <button className="text-xs underline" onClick={() => { setCoupon(null); setCodeInput(""); }}>{t("إزالة")}</button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input className={`${input} !py-2 uppercase`} dir="ltr" placeholder={t("عندك كود خصم؟")} value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && applyCode()} />
                <button className={`${btnGhost} !px-4 !py-2`} onClick={applyCode} disabled={codeBusy || !codeInput.trim()}>{codeBusy ? "…" : t("تطبيق")}</button>
              </div>
            )}
            {codeMsg && <p className="text-xs text-red-600">{codeMsg}</p>}
          </div>
          <dl className="space-y-2 border-t border-neutral-100 pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-neutral-500">{t("المجموع")}</dt><dd>{money(subtotal)}</dd></div>
            {discount > 0 && <div className="flex justify-between font-semibold text-brand-700"><dt>{t("خصم (")}{coupon?.code})</dt><dd>- {money(discount)}</dd></div>}
            <div className="flex justify-between"><dt className="text-neutral-500">{t("الشحن")}</dt><dd>{shipping === 0 ? t("مجاني") : money(shipping)}</dd></div>
            <div className="flex items-end justify-between border-t border-dashed border-neutral-200 pt-3"><dt>{t("الإجمالي")}</dt><dd className="text-2xl font-extrabold text-brand-600">{money(total)}</dd></div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
