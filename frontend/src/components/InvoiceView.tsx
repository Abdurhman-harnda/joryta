"use client";
import Logo from "./Logo";
import { STATUS_AR, money } from "@/lib/ui";
import type { Order } from "@/lib/types";

const PAY: Record<string, string> = { cod: "الدفع عند الاستلام", bank_transfer: "تحويل بنكي", mada: "مدى", visa: "بطاقة ائتمانية" };
const LABEL: Record<string, string> = { notes: "ملاحظات / أسماء" };
function specList(json: string): [string, string][] {
  try { return Object.entries(JSON.parse(json) as Record<string, string>); } catch { return []; }
}

/** The printable invoice / job ticket. ticket = no prices, big specs (for the print station). */
export default function InvoiceView({ o, customerName, ticket = false }: { o: Order; customerName?: string | null; ticket?: boolean }) {
  const discount = o.subtotal + o.shippingFee - o.totalAmount;
  return (
    <article className="invoice rounded-2xl border border-neutral-200 bg-white p-6 sm:p-10">
      <header className="flex items-start justify-between gap-4 border-b border-neutral-200 pb-6">
        <Logo className="h-12 w-auto text-black" />
        <div className="text-end">
          <h1 className="text-2xl font-black">{ticket ? "تذكرة تشغيل" : "فاتورة"} #{o.orderNumber}</h1>
          <div className="text-xs text-neutral-500">{new Date(o.createdAt).toLocaleString("ar-SA")}</div>
          <div className="mt-1 text-xs font-bold text-brand-700">{STATUS_AR[o.status] ?? o.status}</div>
        </div>
      </header>

      <section className="grid gap-4 py-6 text-sm sm:grid-cols-2">
        <div><b>العميل</b><p className="text-neutral-600">{customerName || "—"}</p></div>
        <div><b>عنوان التوصيل</b><p className="text-neutral-600">{o.deliveryAddress ?? "—"}</p></div>
      </section>

      <div className="divide-y divide-neutral-100 border-y border-neutral-200">
        {o.standardItems.map((i) => (
          <div key={i.id} className="flex justify-between gap-3 py-3 text-sm">
            <span><b>{i.productTitle ?? "منتج"}</b> × {i.quantity}{i.customNotes && <em className={`block text-neutral-500 not-italic ${ticket ? "text-base" : "text-xs"}`}>{i.customNotes}</em>}</span>
            {!ticket && <b>{money(i.unitPrice * i.quantity)}</b>}
          </div>
        ))}
        {o.customItems.map((c) => (
          <div key={c.id} className="py-3 text-sm">
            <div className="flex justify-between gap-3"><b>{c.serviceName ?? "طباعة مخصصة"} × {c.quantity}</b>{!ticket && <b>{money(c.unitPrice * c.quantity)}</b>}</div>
            <ul className={`mt-1 space-y-0.5 text-neutral-600 ${ticket ? "text-base" : "text-xs"}`}>
              {specList(c.specificationsJson).map(([k, v]) => <li key={k}>{LABEL[k] ? <b>{LABEL[k]}: </b> : null}{v}</li>)}
            </ul>
          </div>
        ))}
      </div>

      {!ticket && (
        <dl className="ms-auto mt-6 w-full max-w-xs space-y-2 text-sm">
          <div className="flex justify-between"><dt className="text-neutral-500">المجموع</dt><dd>{money(o.subtotal)}</dd></div>
          {discount > 0.001 && <div className="flex justify-between"><dt className="text-neutral-500">الخصم</dt><dd>- {money(discount)}</dd></div>}
          <div className="flex justify-between"><dt className="text-neutral-500">الشحن</dt><dd>{o.shippingFee === 0 ? "مجاني" : money(o.shippingFee)}</dd></div>
          <div className="flex justify-between border-t border-dashed pt-2 text-lg font-black"><dt>الإجمالي</dt><dd>{money(o.totalAmount)}</dd></div>
          <div className="text-xs text-neutral-500">الدفع: {PAY[o.paymentMethod ?? ""] ?? o.paymentMethod ?? "—"}</div>
        </dl>
      )}
      <footer className="mt-10 border-t border-neutral-200 pt-4 text-center text-xs text-neutral-400">جوريتا — مطويات • توزيعات • طباعة خلال 24 ساعة — تبوك</footer>
    </article>
  );
}
