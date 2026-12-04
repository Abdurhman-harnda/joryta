"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, assetUrl, errorMessage } from "@/lib/api";
import Skeleton from "@/components/Skeleton";
import { REQ_STATUS_AR, REQ_STATUS_STYLE, REQ_TYPE_AR, btn, card, input, money } from "@/lib/ui";
import type { AdminProjectRequest, RequestStatus } from "@/lib/types";

const STATUSES = Object.keys(REQ_STATUS_AR) as RequestStatus[];

function Row({ r }: { r: AdminProjectRequest }) {
  const qc = useQueryClient();
  const [status, setStatus] = useState<RequestStatus>(r.status);
  const [price, setPrice] = useState(r.quotedPrice?.toString() ?? "");
  const [note, setNote] = useState(r.adminNote ?? "");
  const save = useMutation({
    mutationFn: () => api.updateRequest(r.id, { status, quotedPrice: price === "" ? null : Number(price), adminNote: note.trim() || null }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "requests"] }); qc.invalidateQueries({ queryKey: ["admin", "stats"] }); },
  });
  return (
    <div className={`${card} space-y-4 p-5`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="text-xs text-neutral-400">{REQ_TYPE_AR[r.requestType]} • {new Date(r.createdAt).toLocaleString("ar-SA")}</div>
          <div className="text-lg font-extrabold">{r.title}</div>
          <div className="text-sm text-neutral-600">{r.customerName ?? "—"} <span dir="ltr" className="text-neutral-400">{r.customerPhone}</span></div>
        </div>
        <span className={`rounded-full px-4 py-1.5 text-xs font-semibold ${REQ_STATUS_STYLE[r.status]}`}>{REQ_STATUS_AR[r.status]}</span>
      </div>
      <p className="whitespace-pre-line rounded-xl bg-neutral-50 p-4 text-sm leading-7">{r.details}</p>
      <div className="flex flex-wrap gap-4 text-xs text-neutral-500">
        {r.deadline && <span>الموعد: {new Date(r.deadline).toLocaleDateString("ar-SA")}</span>}
        {r.fileUrl && <a href={assetUrl(r.fileUrl)} target="_blank" rel="noreferrer" className="font-bold text-brand-600">📎 الملف المرفق</a>}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <select className={input} value={status} onChange={(e) => setStatus(e.target.value as RequestStatus)}>{STATUSES.map((s) => <option key={s} value={s}>{REQ_STATUS_AR[s]}</option>)}</select>
        <input className={input} type="number" min={0} step="0.01" placeholder="السعر المقترح (ر.س)" value={price} onChange={(e) => setPrice(e.target.value)} />
        <button className={btn} disabled={save.isPending} onClick={() => save.mutate()}>{save.isPending ? "جارٍ الحفظ…" : save.isSuccess ? "تم الحفظ ✓" : "حفظ"}</button>
      </div>
      <textarea className={input} rows={2} placeholder="ملاحظة تظهر للعميل (الموافقة، الشروط، موعد التسليم…)" value={note} onChange={(e) => setNote(e.target.value)} />
      {save.isError && <p className="text-sm text-red-600">{errorMessage(save.error)}</p>}
    </div>
  );
}

export default function AdminRequests() {
  const [filter, setFilter] = useState("");
  const q = useQuery({ queryKey: ["admin", "requests", filter], queryFn: () => api.adminRequests(filter || undefined), staleTime: 0 });
  const pill = (on: boolean) => `shrink-0 rounded-full border px-4 py-1.5 text-sm transition ${on ? "border-black bg-black text-white" : "border-neutral-200 hover:border-black"}`;
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-extrabold">الطلبات الخاصة</h1>
      <div className="flex gap-2 overflow-x-auto pb-1">
        <button className={pill(filter === "")} onClick={() => setFilter("")}>الكل</button>
        {STATUSES.map((s) => <button key={s} className={pill(filter === s)} onClick={() => setFilter(s)}>{REQ_STATUS_AR[s]}</button>)}
      </div>
      {q.isLoading && <Skeleton className="h-40" />}
      {q.isError && <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{errorMessage(q.error)}</p>}
      {q.data?.length === 0 && <div className="rounded-2xl bg-neutral-50 py-12 text-center text-neutral-500">لا توجد طلبات.</div>}
      {q.data?.map((r) => <Row key={r.id + r.updatedAt} r={r} />)}
    </div>
  );
}
