"use client";
import { useI18n } from "@/lib/i18n";
import { useEffect, useState } from "react";
import Icon from "./Icons";
import { minutesToCutoff } from "@/lib/store";

/** "Order within 2h 10m and it arrives today" — builds urgency without being pushy. Renders nothing until mounted (no hydration mismatch). */
export default function DeliveryPromise({ className = "" }: { className?: string }) {
  const { t } = useI18n();
  const [m, setM] = useState<number | null>(null);
  useEffect(() => { setM(minutesToCutoff()); const t = setInterval(() => setM(minutesToCutoff()), 30_000); return () => clearInterval(t); }, []);
  if (m === null) return null;
  const left = m > 0 ? t("{0}{1} د", [m >= 60 ? t("{0} س ", [Math.floor(m / 60)]) : "", m % 60]) : "";
  return (
    <div className={`flex items-center gap-2 rounded-xl bg-brand-50 px-4 py-2.5 text-sm text-brand-800 ${className}`}>
      <Icon name="truck" className="h-5 w-5 shrink-0 text-brand-600" />
      {m > 0
        ? <span>{t("اطلب خلال")} <b>{left}</b> {t("ويوصلك")} <b>{t("اليوم")}</b> {t("داخل تبوك (للطلبات الجاهزة)")}</span>
        : <span>{t("الطلبات الآن توصلك")} <b>{t("بكرة")}</b> {t("بإذن الله — وللمطبوعات خلال 24 ساعة")}</span>}
    </div>
  );
}
