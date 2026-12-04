"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import Stars from "@/components/Stars";
import Skeleton from "@/components/Skeleton";
import { btnGhost, card } from "@/lib/ui";

export default function AdminReviews() {
  const qc = useQueryClient();
  const [pending, setPending] = useState(true);
  const list = useQuery({ queryKey: ["admin", "reviews", pending], queryFn: () => api.adminReviews(pending), staleTime: 0 });
  const done = () => qc.invalidateQueries({ queryKey: ["admin", "reviews"] });
  const approve = useMutation({ mutationFn: (v: { id: string; a: boolean }) => api.approveReview(v.id, v.a), onSuccess: done });
  const del = useMutation({ mutationFn: (id: string) => api.deleteReview(id), onSuccess: done });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">التقييمات</h1>
        <div className="flex gap-2 text-sm">
          <button onClick={() => setPending(true)} className={`rounded-full border px-4 py-1.5 ${pending ? "border-black bg-black text-white" : "border-neutral-300"}`}>بانتظار الموافقة</button>
          <button onClick={() => setPending(false)} className={`rounded-full border px-4 py-1.5 ${!pending ? "border-black bg-black text-white" : "border-neutral-300"}`}>الكل</button>
        </div>
      </div>
      {list.isLoading && <Skeleton className="h-24" />}
      {list.data?.length === 0 && <p className="text-neutral-500">لا توجد تقييمات.</p>}
      <div className="space-y-3">
        {list.data?.map((r) => (
          <div key={r.id} className={`${card} flex flex-wrap items-start justify-between gap-4 p-5`}>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-3"><Stars value={r.rating} /><b>{r.productTitle}</b><span className="text-xs text-neutral-400">{r.customerName} • {new Date(r.createdAt).toLocaleDateString("ar-SA")}</span>
                {r.isApproved && <span className="rounded-full bg-brand-100 px-2 py-0.5 text-xs text-brand-700">منشور</span>}</div>
              {r.comment && <p className="mt-2 text-sm leading-7">{r.comment}</p>}
            </div>
            <div className="flex gap-2">
              {r.isApproved
                ? <button className={`${btnGhost} !px-4 !py-2`} onClick={() => approve.mutate({ id: r.id, a: false })}>إخفاء</button>
                : <button className="rounded-full bg-black px-4 py-2 text-sm font-bold text-white" onClick={() => approve.mutate({ id: r.id, a: true })}>نشر</button>}
              <button className={`${btnGhost} !px-4 !py-2 !text-red-600`} onClick={() => confirm("حذف التقييم؟") && del.mutate(r.id)}>حذف</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
