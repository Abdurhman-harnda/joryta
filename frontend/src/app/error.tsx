"use client";
import { useI18n } from "@/lib/i18n";
import Icon from "@/components/Icons";
import { btn, btnGhost } from "@/lib/ui";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  const { t } = useI18n();
  return (
    <div className="mx-auto max-w-md py-24 text-center">
      <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-brand-50 text-brand-600"><Icon name="warning" className="h-10 w-10" /></span>
      <h1 className="mt-6 text-2xl font-extrabold">{t("حدث خطأ غير متوقع")}</h1>
      <p className="mt-2 text-neutral-500">{t("جرّب إعادة المحاولة، وإن استمرت المشكلة تواصل معنا.")}</p>
      <div className="mt-6 flex justify-center gap-3"><button className={btn} onClick={reset}>{t("إعادة المحاولة")}</button><a href="/" className={btnGhost}>{t("الرئيسية")}</a></div>
    </div>
  );
}
