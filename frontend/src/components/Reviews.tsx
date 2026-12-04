"use client";
import { useI18n } from "@/lib/i18n";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { btn, card, input } from "@/lib/ui";
import Stars from "./Stars";

export default function Reviews({ productId }: { productId: string }) {
  const { t, date } = useI18n();
  const { user } = useAuth();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["reviews", productId, !!user], queryFn: () => api.reviews(productId), staleTime: 30_000 });
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const send = useMutation({
    mutationFn: () => api.createReview(productId, { rating, comment }),
    onSuccess: (r) => { setMsg({ ok: true, t: r.message }); setComment(""); qc.invalidateQueries({ queryKey: ["reviews", productId] }); },
    onError: (e) => setMsg({ ok: false, t: errorMessage(e) }),
  });
  const d = q.data;
  if (!d) return null;
  if (d.count === 0 && !d.canReview) return null;   // nothing to show and can't write → keep the page clean

  return (
    <section className="mt-16" id="reviews">
      <h2 className="mb-6 text-2xl font-extrabold">{t("آراء العملاء")}</h2>
      <div className="grid gap-8 md:grid-cols-[220px_1fr]">
        <div className={`${card} h-fit p-5 text-center`}>
          <div className="text-5xl font-black">{d.count ? d.average.toFixed(1) : "—"}</div>
          <div className="mt-2 flex justify-center"><Stars value={d.average} size="h-5 w-5" /></div>
          <div className="mt-1 text-xs text-neutral-500">{d.count} {t("تقييم")}</div>
          <div className="mt-4 space-y-1.5 text-xs">
            {[5, 4, 3, 2, 1].map((n) => (
              <div key={n} className="flex items-center gap-2"><span className="w-3 text-neutral-500">{n}</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-neutral-100"><div className="h-full rounded-full bg-amber-400" style={{ width: `${d.count ? (d.stars[n - 1] / d.count) * 100 : 0}%` }} /></div>
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-4">
          {d.canReview && (
            <form onSubmit={(e) => { e.preventDefault(); setMsg(null); send.mutate(); }} className={`${card} space-y-3 border-brand-600/30 bg-brand-50/40 p-5`}>
              <div className="font-bold">{t("اشتريت هذا المنتج؟ شاركنا رأيك")}</div>
              <Stars value={rating} size="h-7 w-7" onPick={setRating} />
              <textarea className={input} rows={3} maxLength={500} value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t("كيف كانت الجودة والتغليف؟ (اختياري)")} />
              {msg && <p className={`text-sm ${msg.ok ? "text-green-700" : "text-red-600"}`}>{msg.t}</p>}
              <button className={btn} disabled={send.isPending}>{send.isPending ? "…" : t("إرسال التقييم")}</button>
            </form>
          )}
          {!d.canReview && msg?.ok && <p className="rounded-xl bg-green-50 p-4 text-sm text-green-700">{msg.t}</p>}
          {d.alreadyReviewed && !msg && <p className="text-xs text-neutral-400">{t("شكراً — قيّمت هذا المنتج سابقاً.")}</p>}
          {!user && d.count > 0 && <p className="text-xs text-neutral-400"><Link href="/login" className="font-bold text-brand-600">{t("سجّل الدخول")}</Link> {t("لتقييم منتجات اشتريتها.")}</p>}
          {d.items.map((r) => (
            <article key={r.id} className={`${card} p-5`}>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-black text-sm font-bold text-white">{r.name[0]}</span>
                  <div><div className="text-sm font-bold">{r.name}</div><div className="text-[11px] text-green-700">{t("✓ مشتري موثّق")}</div></div></div>
                <div className="text-end"><Stars value={r.rating} /><div className="text-[11px] text-neutral-400">{date(r.createdAt)}</div></div>
              </div>
              {r.comment && <p className="mt-3 text-sm leading-7 text-neutral-700">{r.comment}</p>}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
