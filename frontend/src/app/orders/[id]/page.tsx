"use client";
import { useI18n } from "@/lib/i18n";
import { useCurrency } from "@/lib/currency";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, assetUrl, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { useToast } from "@/lib/toast";
import Confetti from "@/components/Confetti";
import Icon from "@/components/Icons";
import OrderTimeline from "@/components/OrderTimeline";
import Skeleton from "@/components/Skeleton";
import { STATUS_AR, STATUS_STYLE, btn, btnGhost, card } from "@/lib/ui";
import type { OrderCustomItem } from "@/lib/types";

const PAY: Record<string, string> = { cod: "الدفع عند الاستلام", bank_transfer: "تحويل بنكي", mada: "مدى", visa: "بطاقة ائتمانية" };
const WA = process.env.NEXT_PUBLIC_WHATSAPP;
function specs(json: string) { try { return Object.values(JSON.parse(json) as Record<string, string>).join(" • "); } catch { return ""; } }

export default function OrderDetail() {
  const { t, dateTime } = useI18n();
  const { money } = useCurrency();
  const { id } = useParams<{ id: string }>();
  const { user, loading } = useAuth();
  const router = useRouter();
  const qc = useQueryClient();
  const cart = useCart();
  const toast = useToast();
  const [reordering, setReordering] = useState(false);
  const order = useQuery({ queryKey: ["order", id], queryFn: () => api.order(id), enabled: !!user, staleTime: 0 });
  const refresh = () => { qc.invalidateQueries({ queryKey: ["order", id] }); qc.invalidateQueries({ queryKey: ["orders"] }); };
  const approve = useMutation({ mutationFn: (cid: string) => api.approveProof(cid), onSuccess: refresh });
  const cancel = useMutation({ mutationFn: () => api.cancelOrder(id), onSuccess: refresh });
  const reject = useMutation({ mutationFn: (v: { cid: string; reason: string }) => api.rejectProof(v.cid, v.reason), onSuccess: refresh });
  useEffect(() => { if (!loading && !user) router.replace(`/login?next=/orders/${id}`); }, [loading, user, router, id]);

  const placed = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("placed") === "1";
  if (loading || order.isLoading) return <Skeleton className="mx-auto h-96 max-w-3xl" />;
  if (order.isError || !order.data) return <div className="mx-auto max-w-3xl rounded-2xl bg-red-50 p-6 text-red-700">{errorMessage(order.error)} <Link href="/orders" className="font-bold underline">{t("العودة لطلباتي")}</Link></div>;
  const o = order.data;
  const err = approve.error ?? reject.error ?? cancel.error;
  async function reorder() {
    setReordering(true);
    let added = 0;
    for (const i of o.standardItems) {
      if (!i.productId) continue;
      try {
        const p = await api.product(i.productId);
        cart.add({ kind: "std", key: `${p.id}:`, productId: p.id, title: p.titleAr, titleEn: p.titleEn, unitPrice: p.basePrice, quantity: Math.max(i.quantity, p.minOrderQuantity), minQty: p.minOrderQuantity, imageUrl: p.images[0]?.imageUrl ?? null });
        added++;
      } catch { /* product no longer available */ }
    }
    setReordering(false);
    if (added > 0) { toast(t("أُضيف {0} منتج للسلة — راجع الخيارات والسعر", [added]), "ok", "/cart"); }
    else toast(t("المنتجات غير متاحة حالياً"), "err");
  }
  const canCancel = o.status === "PendingPayment" || o.status === "PendingProofApproval";

  function proof(c: OrderCustomItem) {
    if (c.proofApproved) return <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700"><Icon name="check" className="h-4 w-4" /> {t("تم اعتماد التصميم")}</span>;
    if (!c.digitalProofUrl) return <span className="text-sm text-neutral-500">{t("سنرسل لك معاينة رقمية للاعتماد قبل الطباعة…")}</span>;
    return (
      <div className="flex flex-wrap items-center gap-2">
        <a href={assetUrl(c.digitalProofUrl)} target="_blank" rel="noreferrer" className={`${btnGhost} !px-4 !py-2`}><Icon name="eye" className="h-4 w-4" /> {t("معاينة التصميم")}</a>
        <button className={`${btn} !bg-brand-600 !px-4 !py-2 hover:!bg-brand-700`} disabled={approve.isPending} onClick={() => approve.mutate(c.id)}>{t("اعتماد")}</button>
        <button className={`${btnGhost} !px-4 !py-2`} disabled={reject.isPending} onClick={() => { const reason = prompt(t("ما التعديلات المطلوبة؟")); if (reason) reject.mutate({ cid: c.id, reason }); }}>{t("طلب تعديل")}</button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {placed && (
        <><Confetti />
        <div className="relative overflow-hidden rounded-3xl bg-black p-6 text-white">
          <div className="absolute -top-16 start-0 h-48 w-48 rounded-full bg-brand-600/50 blur-3xl" />
          <div className="relative flex items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-600"><Icon name="check" className="h-7 w-7" /></span>
            <div><div className="text-xl font-extrabold">{t("شكراً لك! تم استلام طلبك")}</div><div className="text-sm text-neutral-400">{t("رقم الطلب #")}{o.orderNumber} {t("— سنتواصل معك عند الحاجة.")}</div></div>
          </div>
        </div></>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/orders" className="text-sm text-neutral-500 hover:text-black">{t("← طلباتي")}</Link>
          <h1 className="text-3xl font-extrabold">{t("طلب #")}{o.orderNumber}</h1>
          <div className="text-xs text-neutral-400">{dateTime(o.createdAt)}</div>
        </div>
        <div className="flex items-center gap-2">
          {o.standardItems.length > 0 && <button onClick={reorder} disabled={reordering} className={`${btnGhost} !px-4 !py-2`}>{reordering ? "…" : t("أعد الطلب")}</button>}
          <Link href={`/orders/${o.id}/invoice`} className={`${btnGhost} !px-4 !py-2`}>{t("الفاتورة")}</Link>
          <span className={`rounded-full px-4 py-1.5 text-sm font-semibold ${STATUS_STYLE[o.status] ?? "bg-neutral-100"}`}>{t(STATUS_AR[o.status] ?? o.status)}</span>
        </div>
      </div>

      <div className={`${card} p-5`}><OrderTimeline status={o.status} hasCustom={o.customItems.length > 0} /></div>
      {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{errorMessage(err)}</p>}

      <div className={`${card} divide-y divide-neutral-100`}>
        {o.standardItems.map((i) => (
          <div key={i.id} className="flex justify-between gap-3 p-4 text-sm"><span><b>{i.productTitle ?? t("منتج")}</b> × {i.quantity}{i.customNotes && <em className="block text-xs text-neutral-500">{i.customNotes}</em>}</span><b>{money(i.unitPrice * i.quantity)}</b></div>
        ))}
        {o.customItems.map((c) => (
          <div key={c.id} className="space-y-3 p-4 text-sm">
            <div className="flex justify-between gap-3"><span><b>{c.serviceName ?? t("طباعة مخصصة")}</b> × {c.quantity}{specs(c.specificationsJson) && <em className="block text-xs text-neutral-500">{specs(c.specificationsJson)}</em>}</span><b>{money(c.unitPrice * c.quantity)}</b></div>
            {proof(c)}
          </div>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className={`${card} space-y-1 p-5 text-sm`}><b>{t("عنوان التوصيل")}</b><p className="text-neutral-600">{o.deliveryAddress ?? "—"}</p></div>
        <div className={`${card} space-y-2 p-5 text-sm`}>
          <div className="flex justify-between"><span className="text-neutral-500">{t("طريقة الدفع")}</span><span>{t(PAY[o.paymentMethod ?? ""] ?? o.paymentMethod ?? "—")}</span></div>
          <div className="flex justify-between"><span className="text-neutral-500">{t("المجموع")}</span><span>{money(o.subtotal)}</span></div>
          {o.subtotal + o.shippingFee - o.totalAmount > 0.001 && <div className="flex justify-between font-semibold text-brand-700"><span>{t("الخصم")}</span><span>- {money(o.subtotal + o.shippingFee - o.totalAmount)}</span></div>}
          <div className="flex justify-between"><span className="text-neutral-500">{t("الشحن")}</span><span>{o.shippingFee === 0 ? t("مجاني") : money(o.shippingFee)}</span></div>
          <div className="flex items-end justify-between border-t border-dashed pt-2"><span>{t("الإجمالي")}</span><b className="text-2xl text-brand-600">{money(o.totalAmount)}</b></div>
        </div>
      </div>

      {canCancel && (
        <button className="w-full rounded-full border border-red-200 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50" disabled={cancel.isPending}
          onClick={() => confirm(t("هل تريد إلغاء هذا الطلب؟")) && cancel.mutate()}>{cancel.isPending ? t("جارٍ الإلغاء…") : t("إلغاء الطلب")}</button>
      )}
      {WA && <a href={`https://wa.me/${WA}?text=${encodeURIComponent(`استفسار عن الطلب #${o.orderNumber}`)}`} target="_blank" rel="noreferrer" className={`${btnGhost} w-full`}><Icon name="whatsapp" className="h-5 w-5" /> {t("استفسر عن هذا الطلب عبر واتساب")}</a>}
    </div>
  );
}
