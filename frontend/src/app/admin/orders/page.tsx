"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, assetUrl, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import Skeleton from "@/components/Skeleton";
import Link from "next/link";
import { STATUS_AR, STATUS_STYLE, btn, btnGhost, card, input, money, customerWaLink } from "@/lib/ui";
import { ALL_STATUSES, type AdminCustomItem, type AdminOrder, type OrderStatusName } from "@/lib/types";

function specEntries(json: string): [string, string][] { try { return Object.entries(JSON.parse(json) as Record<string, string>); } catch { return []; } }
function Specs({ json }: { json: string }) {
  const all = specEntries(json);
  const notes = all.find(([k]) => k === "notes")?.[1];
  const rest = all.filter(([k]) => k !== "notes").map(([, v]) => v).join(" • ");
  return (
    <>
      {rest && <div className="text-xs text-neutral-500">{rest}</div>}
      {notes && <div className="rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-sm text-brand-900"><b>نص التخصيص: </b>{notes}</div>}
    </>
  );
}
const WA_MSG: Record<string, string> = {
  InProduction: "طلبك دخل مرحلة التنفيذ ✅",
  ReadyForShipping: "طلبك جاهز 🎉 وبنوصله لك قريب",
  Shipped: "طلبك في الطريق إليك 🚚",
  Completed: "تم تسليم طلبك، شكراً لك 🌷",
};

function ProofUploader({ item, adminId, onDone }: { item: AdminCustomItem; adminId: string; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function pick(file?: File) {
    if (!file) return;
    setBusy(true); setErr("");
    try {
      const up = await api.upload(file, adminId);
      await api.uploadProof(item.id, up.fileUrl.replace(/^https?:\/\/[^/]+/, ""), adminId);
      onDone();
    } catch (e) { setErr(errorMessage(e)); } finally { setBusy(false); }
  }
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {item.uploadedFileUrl && <a href={assetUrl(item.uploadedFileUrl)} target="_blank" rel="noreferrer" className={`${btnGhost} !px-4 !py-2`}>ملف العميل</a>}
        {item.digitalProofUrl && <a href={assetUrl(item.digitalProofUrl)} target="_blank" rel="noreferrer" className={`${btnGhost} !px-4 !py-2`}>المعاينة المرفوعة</a>}
        {item.proofApproved
          ? <span className="text-sm font-bold text-brand-700">✓ اعتمدها العميل</span>
          : <label className={`${btn} cursor-pointer !px-4 !py-2`}>{busy ? "جارٍ الرفع…" : item.digitalProofUrl ? "استبدال المعاينة" : "رفع المعاينة للعميل"}
              <input type="file" hidden disabled={busy} accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => pick(e.target.files?.[0])} /></label>}
      </div>
      {err && <p className="text-xs text-red-600">{err}</p>}
    </div>
  );
}

function exportCsv(rows: AdminOrder[]) {
  const head = ["رقم الطلب", "التاريخ", "العميل", "الجوال", "الحالة", "المجموع", "الشحن", "الإجمالي", "الدفع"];
  const lines = rows.map((o) => [o.orderNumber, o.createdAt, o.customerName ?? "", o.customerPhone ?? "", STATUS_AR[o.status] ?? o.status, o.subtotal, o.shippingFee, o.totalAmount, o.paymentMethod ?? ""]);
  const body = [head, ...lines].map((r) => r.map((v) => {
    let t = String(v);
    if (/^[=+\-@\t\r]/.test(t)) t = "'" + t;   // stop spreadsheet formula injection from customer-supplied names
    return `"${t.replace(/"/g, '""')}"`;
  }).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + body], { type: "text/csv;charset=utf-8" }));
  a.download = "joryta-orders.csv"; a.click();
}

export default function AdminOrders() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [filter, setFilter] = useState<string>("");
  const [open, setOpen] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const orders = useQuery({ queryKey: ["admin", "orders", filter], queryFn: () => api.adminOrders(filter || undefined), staleTime: 0 });
  const refresh = () => { qc.invalidateQueries({ queryKey: ["admin"] }); };
  const setStatus = useMutation({ mutationFn: (v: { id: string; s: OrderStatusName }) => api.setOrderStatus(v.id, v.s), onSuccess: refresh });

  const pill = (on: boolean) => `shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition ${on ? "border-black bg-black text-white" : "border-neutral-200 hover:border-black"}`;

  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-extrabold">الطلبات</h1>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        <button className={pill(filter === "")} onClick={() => setFilter("")}>الكل</button>
        {ALL_STATUSES.map((s) => <button key={s} className={pill(filter === s)} onClick={() => setFilter(s)}>{STATUS_AR[s]}</button>)}
      </div>
      {orders.isLoading && <Skeleton className="h-40" />}
      {orders.isError && <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{errorMessage(orders.error)}</p>}
      {orders.data?.length === 0 && <div className="rounded-2xl bg-neutral-50 py-14 text-center text-neutral-500">لا توجد طلبات.</div>}
      <div className="flex flex-wrap gap-2">
        <input className={`${input} min-w-48 flex-1`} placeholder="ابحث برقم الطلب أو اسم/جوال العميل" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className={`${btnGhost} !px-4 !py-2`} disabled={!orders.data?.length} onClick={() => exportCsv(orders.data ?? [])}>تصدير CSV</button>
      </div>
      {orders.data?.filter((o) => { const t = q.trim().toLowerCase(); return !t || String(o.orderNumber) === t.replace("#", "") || (o.customerName ?? "").toLowerCase().includes(t) || (o.customerPhone ?? "").includes(t); }).map((o: AdminOrder) => (
        <div key={o.id} className={card}>
          <button className="flex w-full flex-wrap items-center justify-between gap-3 p-4 text-start" onClick={() => setOpen(open === o.id ? null : o.id)}>
            <div>
              <div className="font-extrabold">طلب #{o.orderNumber}</div>
              <div className="text-xs text-neutral-400">{new Date(o.createdAt).toLocaleString("ar-SA")} — {o.customerName ?? o.userId.slice(0, 8)}{o.customerPhone && <> — <span dir="ltr">{o.customerPhone}</span></>}</div>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-bold text-brand-600">{money(o.totalAmount)}</span>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS_STYLE[o.status] ?? "bg-neutral-100"}`}>{STATUS_AR[o.status] ?? o.status}</span>
            </div>
          </button>
          {open === o.id && (
            <div className="space-y-4 border-t border-neutral-100 p-4">
              <div className="rounded-xl bg-neutral-50 p-3 text-sm"><b>عنوان التوصيل:</b> {o.deliveryAddress ?? "—"}</div>
              {o.standardItems.map((i) => (
                <div key={i.id} className="flex justify-between text-sm"><span>{i.productTitle ?? "منتج"} × {i.quantity}{i.customNotes && <em className="ms-2 text-neutral-500">({i.customNotes})</em>}</span><span>{money(i.unitPrice * i.quantity)}</span></div>
              ))}
              {o.customItems.map((c) => (
                <div key={c.id} className="space-y-3 rounded-xl bg-neutral-50 p-4 text-sm">
                  <div className="flex justify-between"><b>{c.serviceName ?? "طباعة مخصصة"} × {c.quantity}</b><span>{money(c.unitPrice * c.quantity)}</span></div>
                  <Specs json={c.specificationsJson} />
                  <ProofUploader item={c} adminId={user!.id} onDone={refresh} />
                </div>
              ))}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-dashed pt-4 text-sm">
                <span className="text-neutral-500">الدفع: {o.paymentMethod ?? "—"} — الشحن: {o.shippingFee === 0 ? "مجاني" : money(o.shippingFee)}{o.subtotal + o.shippingFee - o.totalAmount > 0.001 && <b className="text-brand-700"> — خصم {money(o.subtotal + o.shippingFee - o.totalAmount)}</b>}</span>
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/orders/${o.id}/invoice`} className={`${btnGhost} !px-4 !py-2`}>فاتورة / تذكرة</Link>
                  {o.customerPhone && <a className={`${btnGhost} !px-4 !py-2`} target="_blank" rel="noreferrer"
                    href={customerWaLink(o.customerPhone, `هلا ${o.customerName ?? ""} 🌷\nبخصوص طلبك #${o.orderNumber}: ${WA_MSG[o.status] ?? STATUS_AR[o.status] ?? ""}`)}>واتساب العميل</a>}
                  <select className={`${input} !w-auto !py-2`} value={o.status} onChange={(e) => setStatus.mutate({ id: o.id, s: e.target.value as OrderStatusName })} disabled={setStatus.isPending}>
                    {ALL_STATUSES.map((s) => <option key={s} value={s}>{STATUS_AR[s]}</option>)}
                  </select>
                </div>
              </div>
              {setStatus.isError && <p className="text-sm text-red-600">{errorMessage(setStatus.error)}</p>}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
