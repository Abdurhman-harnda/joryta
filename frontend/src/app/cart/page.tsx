"use client";
import { useI18n } from "@/lib/i18n";
import { useCurrency } from "@/lib/currency";
import Link from "next/link";
import { assetUrl } from "@/lib/api";
import { useCart } from "@/lib/cart";
import SafeImg from "@/components/SafeImg";
import Stepper from "@/components/Stepper";
import Icon from "@/components/Icons";
import { btn, btnAccent, card, waLink, money as sar } from "@/lib/ui";
import { FREE_SHIPPING_THRESHOLD } from "@/lib/types";
import CartUpsell from "@/components/CartUpsell";
import DeliveryPromise from "@/components/DeliveryPromise";

export default function Cart() {
  const { t, tx } = useI18n();
  const { money } = useCurrency();
  const { lines, ready, remove, setQty, setNote, subtotal, shipping, total } = useCart();

  if (ready && lines.length === 0)
    return (
      <div className="mx-auto max-w-sm py-20 text-center">
        <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-neutral-100 text-neutral-400"><Icon name="cart" className="h-9 w-9" /></span>
        <h1 className="mt-6 text-2xl font-extrabold">{t("سلتك فارغة")}</h1>
        <p className="mt-2 text-neutral-500">{t("ابدأ بإضافة منتجات أو صمّم طلب طباعة.")}</p>
        <Link href="/products" className={`${btn} mt-6`}>{t("تصفح المنتجات")}</Link>
        <div className="mt-12 text-start"><CartUpsell title={t("ابدأ من هنا")} /></div>
      </div>
    );

  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  return (
    <div>
      <h1 className="mb-6 text-3xl font-extrabold">{t("السلة")}</h1>
      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {lines.map((l) => (
            <div key={l.key} className={`${card} flex flex-wrap items-center gap-4 p-4`}>
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-neutral-100">
                {l.kind === "std"
                  ? <SafeImg src={l.imageUrl ? assetUrl(l.imageUrl) : null} alt="" className="h-full w-full object-cover" />
                  : <div className="flex h-full w-full items-center justify-center bg-black text-white"><Icon name="printer" className="h-8 w-8" /></div>}
              </div>
              <div className="min-w-40 flex-1">
                <div className="font-bold">{tx(l.title, l.kind === "std" ? l.titleEn : null)}</div>
                {l.kind === "std" && !!l.optionLabels?.length && <div className="mt-1 text-xs leading-5 text-neutral-500">{l.optionLabels.join(" • ")}</div>}
                {l.kind === "custom" && <div className="mt-1 text-xs leading-5 text-neutral-500">{l.optionLabels.join(" • ")}{l.notes && <><br />✎ {l.notes}</>}{l.fileName && <><br />📎 {l.fileName}</>}</div>}
                <div className="mt-1 text-sm text-neutral-500">{money(l.unitPrice)} {t("/ وحدة")}</div>
                {l.kind === "std" && (
                  <input value={l.note ?? ""} maxLength={l.optionIds?.length ? 250 : 500} onChange={(e) => setNote(l.key, e.target.value)} placeholder={t("ملاحظة للمنتج (الاسم، العبارة، المناسبة…)")}
                    className="mt-2 w-full rounded-lg border border-neutral-200 px-3 py-1.5 text-xs outline-none transition focus:border-brand-600" />
                )}
              </div>
              <Stepper value={l.quantity} min={l.kind === "std" ? l.minQty : 1} onChange={(q) => setQty(l.key, q)} />
              <div className="w-28 text-end text-lg font-extrabold">{money(l.unitPrice * l.quantity)}</div>
              <button onClick={() => remove(l.key)} className="rounded-full p-2 text-neutral-400 transition hover:bg-red-50 hover:text-red-600" aria-label={t("حذف")}><Icon name="trash" className="h-5 w-5" /></button>
            </div>
          ))}
          <Link href="/products" className="inline-block text-sm font-bold text-brand-600">{t("← متابعة التسوق")}</Link>
        </div>

        <aside className={`${card} h-fit space-y-5 p-6 shadow-xl shadow-neutral-200/60 lg:sticky lg:top-24`}>
          <h2 className="font-bold">{t("ملخص الطلب")}</h2>
          <div className="rounded-xl bg-neutral-50 p-4 text-sm">
            <div className="mb-2 flex items-center gap-2 font-medium"><Icon name="truck" className="h-4 w-4 text-brand-600" />
              {remaining === 0 ? t("حصلت على شحن مجاني 🎉") : <>{t("أضف")} <b className="text-brand-600">{money(remaining)}</b> {t("للحصول على شحن مجاني")}</>}
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-neutral-200"><div className="h-full rounded-full bg-brand-600 transition-all duration-500" style={{ width: `${Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100)}%` }} /></div>
          </div>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-neutral-500">{t("المجموع")}</dt><dd>{money(subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-neutral-500">{t("الشحن")}</dt><dd>{shipping === 0 ? t("مجاني") : money(shipping)}</dd></div>
            <div className="flex items-end justify-between border-t border-dashed border-neutral-200 pt-3"><dt>{t("الإجمالي")}</dt><dd className="text-2xl font-extrabold text-brand-600">{money(total)}</dd></div>
          </dl>
          <Link href="/checkout" className={`${btnAccent} w-full`}>{t("المتابعة للدفع")}</Link>
          {(() => {
            const href = waLink(`مرحباً جوريتا، أحتاج عرض سعر لهذه السلة:\n${lines.map((l) => `• ${l.title} × ${l.quantity}`).join("\n")}\nالإجمالي: ${sar(total)}`);
            return href ? <a href={href} target="_blank" rel="noreferrer" className={`${btn} w-full !bg-white !text-black border border-neutral-300 hover:!border-black`}>{t("اطلب عرض سعر عبر واتساب")}</a> : null;
          })()}
          <ul className="space-y-2 text-xs text-neutral-500">
            <li className="flex items-center gap-2"><Icon name="clock" className="h-4 w-4 text-brand-600" /> {t("الطباعة خلال 24 ساعة")}</li>
            <li className="flex items-center gap-2"><Icon name="truck" className="h-4 w-4 text-brand-600" /> {t("توصيل في نفس اليوم داخل تبوك")}</li>
          </ul>
          <DeliveryPromise />
          <p className="text-center text-xs text-neutral-400">{t("الأسعار تقديرية وتُحسب نهائياً عند إنشاء الطلب.")}</p>
        </aside>
      </div>
      <CartUpsell />
    </div>
  );
}
