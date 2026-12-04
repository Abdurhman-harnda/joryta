"use client";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import InvoiceView from "@/components/InvoiceView";
import Skeleton from "@/components/Skeleton";
import { btn } from "@/lib/ui";

/** Public invoice (signed link). Anyone with the link can view it — no login. */
export default function PublicInvoice() {
  const { id, token } = useParams<{ id: string; token: string }>();
  const q = useQuery({ queryKey: ["public-invoice", id, token], queryFn: () => api.publicInvoice(id, token), retry: false });
  if (q.isLoading) return <Skeleton className="mx-auto h-96 max-w-3xl" />;
  if (!q.data) return <p className="py-20 text-center text-neutral-500">رابط الفاتورة غير صالح.</p>;
  return (
    <div className="mx-auto max-w-3xl">
      <div className="no-print mb-4 flex justify-end"><button className={`${btn} !px-4 !py-2`} onClick={() => window.print()}>طباعة / حفظ PDF</button></div>
      <InvoiceView o={q.data.order} customerName={q.data.customerName} />
    </div>
  );
}
