"use client";
import { useI18n } from "@/lib/i18n";
import { useCurrency } from "@/lib/currency";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, assetUrl, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/lib/toast";
import Icon, { type IconName } from "@/components/Icons";
import Skeleton from "@/components/Skeleton";
import Uploader from "@/components/Uploader";
import { Field } from "@/components/Modal";
import { Reveal } from "@/components/Motion";
import { REQ_STATUS_AR, REQ_STATUS_STYLE, REQ_TYPE_AR, btnAccent, card, eyebrow, input, waLink } from "@/lib/ui";
import type { RequestType } from "@/lib/types";

const TYPES: { v: RequestType; icon: IconName; t: string; d: string }[] = [
  { v: "project", icon: "grad", t: "مشروع جامعي", d: "مشاريع وتقارير تحتاج مراجعة وقبولاً مسبقاً" },
  { v: "model", icon: "cube", t: "مجسم", d: "مجسمات ونماذج للمدارس والمعارض" },
  { v: "other", icon: "sparkle", t: "طلب آخر", d: "أي فكرة طباعة خاصة تحتاج تسعيراً" },
];

export default function Requests() {
  const { t, date } = useI18n();
  const tr = t;
  const { money } = useCurrency();
  const { user, loading } = useAuth();
  const router = useRouter();
  const qc = useQueryClient();
  const toast = useToast();
  const [type, setType] = useState<RequestType>("project");
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [deadline, setDeadline] = useState("");
  const [file, setFile] = useState<{ url: string; name: string } | null>(null);
  const [uploaderKey, setUploaderKey] = useState(0);
  const [err, setErr] = useState("");

  useEffect(() => { if (!loading && !user) router.replace("/login?next=/requests"); }, [loading, user, router]);
  const list = useQuery({ queryKey: ["requests"], queryFn: api.myRequests, enabled: !!user, staleTime: 0, refetchOnMount: "always" });
  const create = useMutation({
    mutationFn: () => api.createRequest({ requestType: type, title, details, deadline: deadline || null, fileUrl: file?.url ?? null }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["requests"] });
      setTitle(""); setDetails(""); setDeadline(""); setFile(null); setUploaderKey((k) => k + 1); setErr("");
      toast(t("تم إرسال طلبك — سنراجعه ونرد عليك"));
    },
    onError: (e) => setErr(errorMessage(e)),
  });
  const cancel = useMutation({ mutationFn: (id: string) => api.cancelRequest(id), onSuccess: () => qc.invalidateQueries({ queryKey: ["requests"] }) });

  if (loading || !user) return <Skeleton className="mx-auto h-96 max-w-3xl" />;
  const ask = (t: string) => waLink(`مرحباً جوريتا، بخصوص طلبي الخاص: ${t}`);

  return (
    <div className="mx-auto max-w-3xl space-y-10">
      <Reveal>
        <div className={eyebrow}>{t("طلبات خاصة")}</div>
        <h1 className="mt-1 text-3xl font-extrabold">{t("مشاريع ومجسمات وطلبات خاصة")}</h1>
        <p className="mt-3 leading-8 text-neutral-600">{t("بعض الأعمال — مثل المشاريع الجامعية والمجسمات — نراجعها أولاً ونتأكد من إمكانية تنفيذها وسعرها، ولا نبدأ إلا بعد موافقتك وموافقتنا.")}</p>
      </Reveal>

      <form onSubmit={(e) => { e.preventDefault(); setErr(""); create.mutate(); }} className={`${card} space-y-5 p-6`}>
        <div className="grid gap-3 sm:grid-cols-3">
          {TYPES.map((t) => (
            <button type="button" key={t.v} onClick={() => setType(t.v)}
              className={`rounded-2xl border p-4 text-start transition ${type === t.v ? "border-brand-600 bg-brand-50 ring-2 ring-brand-600/20" : "border-neutral-200 hover:border-neutral-400"}`}>
              <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${type === t.v ? "bg-brand-600 text-white" : "bg-neutral-100"}`}><Icon name={t.icon} className="h-6 w-6" /></span>
              <div className="mt-3 font-bold">{tr(t.t)}</div><div className="mt-0.5 text-xs leading-5 text-neutral-500">{tr(t.d)}</div>
            </button>
          ))}
        </div>
        <Field label={t("عنوان الطلب *")}><input className={input} required minLength={3} maxLength={150} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t("مثال: مجسم للنظام الشمسي / مشروع مقرر تقنية المعلومات")} /></Field>
        <Field label={t("التفاصيل *")}><textarea className={input} rows={5} required minLength={10} maxLength={4000} value={details} onChange={(e) => setDetails(e.target.value)} placeholder={t("اشرح المطلوب بالتفصيل: المتطلبات، المقاسات، المواد، عدد النسخ…")} /></Field>
        <Field label={t("الموعد المطلوب (اختياري)")}><input type="date" className={input} min={new Date().toISOString().slice(0, 10)} value={deadline} onChange={(e) => setDeadline(e.target.value)} /></Field>
        <div>
          <div className="mb-1.5 text-sm text-neutral-500">{t("ملف مرفق (اختياري)")}</div>
          <Uploader key={uploaderKey} userId={user.id} maxMb={50} onUploaded={(r) => setFile({ url: r.fileUrl, name: r.originalFileName })} />
          {file && <p className="mt-2 text-xs text-neutral-500">📎 {file.name}</p>}
        </div>
        {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{err}</p>}
        <button className={`${btnAccent} w-full`} disabled={create.isPending}>{create.isPending ? t("جارٍ الإرسال…") : t("إرسال الطلب للمراجعة")}</button>
        <p className="text-center text-xs text-neutral-400">{t("إرسال الطلب لا يعني الموافقة عليه. سنرد عليك بالقبول والسعر قبل أي تنفيذ.")}</p>
      </form>

      <section className="space-y-4">
        <h2 className="text-xl font-bold">{t("طلباتي الخاصة")}</h2>
        {list.isLoading && <Skeleton className="h-28" />}
        {list.isError && <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{errorMessage(list.error)}</p>}
        {list.data?.length === 0 && <div className="rounded-2xl bg-neutral-50 py-12 text-center text-neutral-500">{t("لا توجد طلبات خاصة بعد.")}</div>}
        <AnimatePresence initial={false}>
          {list.data?.map((r) => (
            <motion.div key={r.id} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className={`${card} space-y-3 p-5`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="text-xs text-neutral-400">{tr(REQ_TYPE_AR[r.requestType])} • {date(r.createdAt)}</div>
                  <div className="text-lg font-extrabold">{r.title}</div>
                </div>
                <span className={`rounded-full px-4 py-1.5 text-xs font-semibold ${REQ_STATUS_STYLE[r.status]}`}>{tr(REQ_STATUS_AR[r.status] ?? r.status)}</span>
              </div>
              <p className="whitespace-pre-line text-sm leading-7 text-neutral-600">{r.details}</p>
              {r.deadline && <div className="text-xs text-neutral-500">{t("الموعد المطلوب:")} {date(r.deadline)}</div>}
              {r.fileUrl && <a href={assetUrl(r.fileUrl)} target="_blank" rel="noreferrer" className="inline-block text-xs font-bold text-brand-600">{t("📎 الملف المرفق")}</a>}
              {(r.quotedPrice !== null || r.adminNote) && (
                <div className="space-y-1 rounded-xl bg-brand-50 p-4 text-sm">
                  {r.quotedPrice !== null && <div>{t("السعر المقترح:")} <b className="text-lg text-brand-600">{money(r.quotedPrice)}</b></div>}
                  {r.adminNote && <div className="text-neutral-700">{r.adminNote}</div>}
                </div>
              )}
              <div className="flex flex-wrap gap-2 text-sm">
                {ask(r.title) && <a href={ask(r.title)!} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 rounded-full border border-neutral-200 px-4 py-1.5 transition hover:border-black"><Icon name="whatsapp" className="h-4 w-4" /> {t("تواصل بخصوص الطلب")}</a>}
                {["pending", "quoted", "approved"].includes(r.status) && (
                  <button className="rounded-full px-4 py-1.5 text-red-600 transition hover:bg-red-50" disabled={cancel.isPending} onClick={() => confirm(t("إلغاء هذا الطلب؟")) && cancel.mutate(r.id)}>{t("إلغاء الطلب")}</button>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </section>
      <p className="text-center text-xs text-neutral-400">{t("تحتاج طباعة عادية؟")} <Link href="/#services" className="font-bold text-brand-600">{t("اطلبها مباشرة")}</Link></p>
    </div>
  );
}
