"use client";
import { useI18n } from "@/lib/i18n";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import AuthShell from "@/components/AuthShell";
import PasswordInput from "@/components/PasswordInput";
import PasswordHint from "@/components/PasswordHint";
import ConfirmMatch from "@/components/ConfirmMatch";
import { passwordProblem } from "@/lib/password";
import { isSaudiMobile, normalizePhone } from "@/lib/phone";
import { btn, input } from "@/lib/ui";

export default function Register() {
  const { t } = useI18n();
  const { register } = useAuth();
  const router = useRouter();
  const [f, setF] = useState({ fullName: "", email: "", phone: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const phone = normalizePhone(f.phone);
    if (!isSaudiMobile(phone)) { setError(t("اكتب رقم جوال سعودي صحيح يبدأ بـ 05 (10 أرقام).")); return; }
    const pw = passwordProblem(f.password, [f.fullName, f.email, f.phone]);
    if (pw) return setError(t(pw));
    if (f.password !== f.confirm) return setError(t("كلمتا المرور غير متطابقتين."));
    setBusy(true); setError("");
    try {
      await register({ fullName: f.fullName, email: f.email || null, phone, password: f.password });
      router.push("/");
    } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  }

  return (
    <AuthShell title={t("إنشاء حساب")} subtitle={t("ابدأ بطلب أول طباعة في دقائق")}>
      <form onSubmit={submit} className="space-y-4">
        <input className={input} placeholder={t("الاسم الكامل")} value={f.fullName} onChange={set("fullName")} required />
        <input className={input} type="tel" inputMode="numeric" autoComplete="tel" dir="ltr" placeholder="05xxxxxxxx" value={f.phone} onChange={set("phone")} required />
        <input className={input} type="email" dir="ltr" placeholder={t("البريد الإلكتروني (اختياري)")} value={f.email} onChange={set("email")} />
        <PasswordInput placeholder={t("كلمة المرور (8 أحرف على الأقل)")} autoComplete="new-password" value={f.password} onChange={set("password")} required minLength={8} maxLength={128} />
        <PasswordHint value={f.password} personal={[f.fullName, f.email, f.phone]} />
        <PasswordInput placeholder={t("تأكيد كلمة المرور")} autoComplete="new-password" value={f.confirm} onChange={set("confirm")} required maxLength={128} />
        <ConfirmMatch a={f.password} b={f.confirm} />
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
        <button className={`${btn} w-full`} disabled={busy}>{busy ? "…" : t("تسجيل")}</button>
        <p className="text-center text-sm text-neutral-500">{t("لديك حساب؟")} <Link href="/login" className="font-bold text-brand-600">{t("سجّل الدخول")}</Link></p>
      </form>
    </AuthShell>
  );
}
