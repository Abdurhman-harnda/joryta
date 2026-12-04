"use client";
import { useI18n } from "@/lib/i18n";
import { passwordChecks, passwordProblem, passwordScore } from "@/lib/password";

const LEVELS = [
  { l: "", c: "bg-neutral-200", t: "text-neutral-400" },
  { l: "ضعيفة", c: "bg-red-500", t: "text-red-600" },
  { l: "مقبولة", c: "bg-amber-500", t: "text-amber-600" },
  { l: "جيدة", c: "bg-lime-500", t: "text-lime-700" },
  { l: "قوية 💪", c: "bg-green-600", t: "text-green-700" },
];

function Rule({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors duration-300 ${ok ? "border-green-200 bg-green-50 text-green-700" : "border-neutral-200 bg-white text-neutral-400"}`}>
      <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        {ok ? <path d="M3 8.5l3.2 3L13 4.5" /> : <circle cx="8" cy="8" r="4.2" />}
      </svg>
      {children}
    </span>
  );
}

export default function PasswordHint({ value, personal = [] }: { value: string; personal?: string[] }) {
  const { t } = useI18n();
  const ck = passwordChecks(value, personal);
  const problem = value ? passwordProblem(value, personal) : null;
  const level = !value || problem ? (value ? 1 : 0) : Math.max(2, passwordScore(value));
  const lv = LEVELS[level];
  return (
    <div className="space-y-2.5 rounded-xl bg-neutral-50 p-3" aria-live="polite">
      <div className="flex items-center gap-3">
        <div className="flex flex-1 gap-1.5">
          {[1, 2, 3, 4].map((i) => (
            <span key={i} className="h-2 flex-1 overflow-hidden rounded-full bg-neutral-200">
              <span className={`block h-full rtl:origin-right ltr:origin-left rounded-full transition-all duration-500 ${lv.c}`} style={{ transform: `scaleX(${i <= level ? 1 : 0})`, opacity: i <= level ? 1 : 0 }} />
            </span>
          ))}
        </div>
        <span className={`min-w-14 text-end text-xs font-bold transition-colors ${lv.t}`}>{t(lv.l)}</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Rule ok={ck.len}>{t("8 أحرف أو أكثر")}</Rule>
        <Rule ok={ck.mix}>{t("حروف وأرقام")}</Rule>
        <Rule ok={ck.safe}>{t("غير شائعة")}</Rule>
      </div>
      {problem && value.length >= 8 && <p className="text-xs text-red-600">{t(problem)}</p>}
    </div>
  );
}
