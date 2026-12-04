"use client";
import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/lib/toast";
import InvoiceView from "@/components/InvoiceView";
import Skeleton from "@/components/Skeleton";
import { btn, btnGhost } from "@/lib/ui";
import { isStaff } from "@/lib/roles";

/** Invoice for the owner/staff. Share = signed public link (works without login) via WhatsApp / copy. */
export default function Invoice() {
  const { id } = useParams<{ id: string }>();
  const { user, loading } = useAuth();
  const toast = useToast();
  const [ticket, setTicket] = useState(false);
  const order = useQuery({ queryKey: ["order", id], queryFn: () => api.order(id), enabled: !!user, staleTime: 0 });

  if (loading || order.isLoading || !user) return <Skeleton className="mx-auto h-96 max-w-3xl" />;
  if (!order.data) return <p className="py-20 text-center text-neutral-500">الطلب غير موجود.</p>;
  const o = order.data;
  const staff = isStaff(user);

  const link = async () => `${window.location.origin}/i/${o.id}/${await api.shareToken(o.id)}`;
  const shareWa = async () => {
    try { window.open(`https://wa.me/?text=${encodeURIComponent(`فاتورة طلب #${o.orderNumber} من جوريتا:\n${await link()}`)}`, "_blank"); }
    catch { toast("تعذّر إنشاء الرابط", "err"); }
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(await link()); toast("تم نسخ رابط الفاتورة"); }
    catch { toast("تعذّر النسخ", "err"); }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2">
        <Link href={staff ? "/admin/orders" : `/orders/${o.id}`} className="text-sm text-neutral-500 hover:text-black">← رجوع</Link>
        <div className="flex flex-wrap gap-2">
          {staff && <button className={`${btnGhost} !px-4 !py-2`} onClick={() => setTicket((t) => !t)}>{ticket ? "عرض الفاتورة" : "تذكرة التشغيل"}</button>}
          {!ticket && <button className={`${btnGhost} !px-4 !py-2`} onClick={shareWa}>مشاركة واتساب</button>}
          {!ticket && <button className={`${btnGhost} !px-4 !py-2`} onClick={copy}>نسخ الرابط</button>}
          <button className={`${btn} !px-4 !py-2`} onClick={() => window.print()}>طباعة / PDF</button>
        </div>
      </div>
      <InvoiceView o={o} customerName={staff ? null : user.fullName} ticket={ticket} />
    </div>
  );
}
