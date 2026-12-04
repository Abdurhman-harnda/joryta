"use client";
import { useI18n } from "@/lib/i18n";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import AuthShell from "@/components/AuthShell";
import PasswordInput from "@/components/PasswordInput";
import OtpLogin from "@/components/OtpLogin";
import { normalizePhone } from "@/lib/phone";
import { btn, input } from "@/lib/ui";

export default function Login() {
  const { t } = useI18n();
  const { login } = useAuth();
  const router = useRouter();
  const [emailOrPhone, setId] = useState("");
  const [password, setPw] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"password" | "otp">("password");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      await login({ emailOrPhone: emailOrPhone.includes("@") ? emailOrPhone.trim() : normalizePhone(emailOrPhone), password });
      router.push(new URLSearchParams(window.location.search).get("next") || "/");
    } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  }

  return (
    <AuthShell title={t("أهلاً بعودتك")} subtitle={t("سجّل الدخول لمتابعة طلباتك")}>
      <div className="mb-5 grid grid-cols-2 gap-1 rounded-full bg-neutral-100 p-1 text-sm font-semibold" role="tablist">
        {([["password", t("كلمة المرور")], ["otp", t("رمز تأكيد (OTP)")]] as const).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={mode === k} onClick={() => setMode(k)}
            className={`rounded-full py-2 transition ${mode === k ? "bg-white text-black shadow" : "text-neutral-500 hover:text-black"}`}>{l}</button>
        ))}
      </div>
      {mode === "otp" ? <OtpLogin /> : (
      <form onSubmit={submit} className="space-y-4">
        <input className={input} placeholder={t("رقم الجوال (05xxxxxxxx) أو البريد")} autoComplete="username" value={emailOrPhone} onChange={(e) => setId(e.target.value)} required />
        <PasswordInput placeholder={t("كلمة المرور")} autoComplete="current-password" value={password} onChange={(e) => setPw(e.target.value)} required />
        <div className="text-end"><Link href="/forgot-password" className="text-xs text-neutral-500 hover:text-brand-600">{t("نسيت كلمة المرور؟")}</Link></div>
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
        <button className={`${btn} w-full`} disabled={busy}>{busy ? "…" : t("دخول")}</button>
      </form>
      )}
      <p className="mt-4 text-center text-sm text-neutral-500">{t("ليس لديك حساب؟")} <Link href="/register" className="font-bold text-brand-600">{t("أنشئ حساباً")}</Link></p>
    </AuthShell>
  );
}
