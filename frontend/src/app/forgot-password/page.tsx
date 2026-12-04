"use client";
import { useI18n } from "@/lib/i18n";
import { useState } from "react";
import Link from "next/link";
import { api, errorMessage } from "@/lib/api";
import AuthShell from "@/components/AuthShell";
import { btn, input, waLink } from "@/lib/ui";

export default function Forgot() {
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [done, setDone] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const wa = waLink("مرحباً جوريتا، نسيت كلمة المرور وأحتاج مساعدة في استعادة حسابي.");
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    try { setDone((await api.forgotPassword(email.trim())).message); } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  }
  return (
    <AuthShell title={t("نسيت كلمة المرور؟")} subtitle={t("أدخل بريدك وسنرسل لك رابط الاستعادة")}>
      {done ? (
        <div className="space-y-4 text-center"><p className="rounded-xl bg-green-50 p-4 text-sm text-green-700">{done}</p><Link href="/login" className="text-sm font-bold text-brand-600">{t("العودة لتسجيل الدخول")}</Link></div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <input type="email" dir="ltr" className={input} placeholder={t("البريد الإلكتروني المسجّل")} value={email} onChange={(e) => setEmail(e.target.value)} required />
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
          <button className={`${btn} w-full`} disabled={busy}>{busy ? "…" : t("إرسال الرابط")}</button>
          <p className="text-center text-xs text-neutral-500">{t("ما سجّلت ببريد؟")} {wa ? <a href={wa} target="_blank" rel="noreferrer" className="font-bold text-brand-600">{t("تواصل معنا عبر واتساب")}</a> : t("تواصل معنا")} {t("ونساعدك.")}</p>
          <p className="text-center text-sm"><Link href="/login" className="text-neutral-500 hover:text-black">{t("← رجوع")}</Link></p>
        </form>
      )}
    </AuthShell>
  );
}
