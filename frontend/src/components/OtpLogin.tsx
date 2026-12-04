"use client";
import { useI18n } from "@/lib/i18n";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { normalizePhone } from "@/lib/phone";
import { btn, input } from "@/lib/ui";

const LEN = 6;

/** Passwordless login: enter e-mail or phone → get a 6-digit code → done. */
export default function OtpLogin() {
  const { t } = useI18n();
  const { otpLogin } = useAuth();
  const router = useRouter();
  const [id, setId] = useState("");
  const [step, setStep] = useState<"id" | "code">("id");
  const [digits, setDigits] = useState<string[]>(Array(LEN).fill(""));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [wait, setWait] = useState(0);
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const identifier = () => (id.includes("@") ? id.trim().toLowerCase() : normalizePhone(id));

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    if (id.trim().length < 5) return setError(t("اكتب رقم الجوال أو البريد الإلكتروني."));
    setBusy(true); setError("");
    try {
      const r = await api.otpRequest(identifier());
      setInfo(r.message); setStep("code"); setWait(45); setDigits(Array(LEN).fill(""));
      setTimeout(() => refs.current[0]?.focus(), 50);
    } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  }

  async function verify(code: string) {
    setBusy(true); setError("");
    try {
      await otpLogin(identifier(), code);
      router.push(new URLSearchParams(window.location.search).get("next") || "/");
    } catch (err) {
      setError(errorMessage(err)); setDigits(Array(LEN).fill(""));
      setTimeout(() => refs.current[0]?.focus(), 50);
    } finally { setBusy(false); }
  }

  function setAt(i: number, v: string) {
    const clean = v.replace(/\D/g, "");
    if (!clean) { setDigits((d) => d.map((x, k) => (k === i ? "" : x))); return; }
    // paste or fast typing: spread across boxes
    const next = [...digits];
    clean.slice(0, LEN - i).split("").forEach((ch, k) => (next[i + k] = ch));
    setDigits(next);
    const last = Math.min(LEN - 1, i + clean.length);
    refs.current[last]?.focus();
    if (next.every(Boolean)) verify(next.join(""));
  }

  if (step === "id") {
    return (
      <form onSubmit={send} className="space-y-4">
        <input className={input} placeholder={t("رقم الجوال (05xxxxxxxx) أو البريد")} autoComplete="username" value={id} onChange={(e) => setId(e.target.value)} required />
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
        <button className={`${btn} w-full`} disabled={busy}>{busy ? "…" : t("أرسل لي رمز الدخول")}</button>
        <p className="text-center text-xs text-neutral-500">{t("بدون كلمة مرور — نرسل لك رمزاً من 6 أرقام.")}</p>
      </form>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-center text-sm text-neutral-600">{info}</p>
      <div className="flex justify-center gap-2" dir="ltr">
        {digits.map((d, i) => (
          <input key={i} ref={(el) => { refs.current[i] = el; }} value={d} inputMode="numeric" autoComplete={i === 0 ? "one-time-code" : "off"} maxLength={LEN}
            aria-label={t("الخانة {0}", [i + 1])} disabled={busy}
            onChange={(e) => setAt(i, e.target.value)}
            onKeyDown={(e) => { if (e.key === "Backspace" && !digits[i] && i > 0) refs.current[i - 1]?.focus(); }}
            className="h-14 w-11 rounded-xl border border-neutral-300 bg-white text-center text-2xl font-bold outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/30 disabled:opacity-50" />
        ))}
      </div>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-center text-sm text-red-600">{error}</p>}
      <button className={`${btn} w-full`} disabled={busy || digits.some((x) => !x)} onClick={() => verify(digits.join(""))}>{busy ? "…" : t("دخول")}</button>
      <div className="flex items-center justify-between text-sm">
        <button onClick={() => { setStep("id"); setError(""); }} className="text-neutral-500 hover:text-black">{t("← تغيير الرقم/البريد")}</button>
        <button onClick={() => send()} disabled={wait > 0 || busy} className="font-bold text-brand-600 disabled:text-neutral-400">{wait > 0 ? t("إعادة الإرسال بعد {0}ث", [wait]) : t("إعادة إرسال الرمز")}</button>
      </div>
    </div>
  );
}
