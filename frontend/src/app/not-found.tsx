"use client";
import { useI18n } from "@/lib/i18n";
import Link from "next/link";
import { btn, btnGhost } from "@/lib/ui";

export default function NotFound() {
  const { t } = useI18n();
  return (
    <div className="mx-auto max-w-md py-24 text-center">
      <div className="text-8xl font-black text-brand-600">404</div>
      <h1 className="mt-4 text-2xl font-extrabold">{t("الصفحة غير موجودة")}</h1>
      <p className="mt-2 text-neutral-500">{t("ربما تغيّر الرابط أو لم تعد الصفحة متاحة.")}</p>
      <div className="mt-6 flex justify-center gap-3"><Link href="/" className={btn}>{t("الرئيسية")}</Link><Link href="/products" className={btnGhost}>{t("تصفح المنتجات")}</Link></div>
    </div>
  );
}
