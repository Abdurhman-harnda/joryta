"use client";
import { useI18n } from "@/lib/i18n";
import { useState } from "react";
import Link from "next/link";
import { api, errorMessage } from "@/lib/api";
import AuthShell from "@/components/AuthShell";
import PasswordInput from "@/components/PasswordInput";
import PasswordHint from "@/components/PasswordHint";
import ConfirmMatch from "@/components/ConfirmMatch";
import { passwordProblem } from "@/lib/password";
import { btn } from "@/lib/ui";

export default function Reset() {
  const { t } = useI18n();
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [done, setDone] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError("");
    const token = new URLSearchParams(window.location.search).get("token") ?? "";
    const problem = passwordProblem(pw);
    if (problem) return setError(t(problem));
    if (pw !== pw2) return setError(t("كلمتا المرور غير متطابقتين."));
    setBusy(true);
    try { setDone((await api.resetPassword(token, pw)).message); } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  }
  return (
    <AuthShell title={t("كلمة مرور جديدة")} subtitle={t("اختر كلمة مرور قوية لحسابك")}>
      {done ? (
        <div className="space-y-4 text-center"><p className="rounded-xl bg-green-50 p-4 text-sm text-green-700">{done}</p><Link href="/login" className={`${btn} w-full`}>{t("تسجيل الدخول")}</Link></div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <PasswordInput placeholder={t("كلمة المرور الجديدة (8 أحرف على الأقل)")} autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} required />
          <PasswordHint value={pw} />
          <PasswordInput placeholder={t("تأكيد كلمة المرور")} autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} required maxLength={128} />
          <ConfirmMatch a={pw} b={pw2} />
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
          <button className={`${btn} w-full`} disabled={busy}>{busy ? "…" : t("حفظ")}</button>
        </form>
      )}
    </AuthShell>
  );
}
