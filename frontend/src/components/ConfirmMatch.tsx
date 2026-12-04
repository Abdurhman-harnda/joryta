"use client";
import { useI18n } from "@/lib/i18n";
/** Small live indicator under the "confirm password" field. */
export default function ConfirmMatch({ a, b }: { a: string; b: string }) {
  const { t } = useI18n();
  if (!b) return null;
  const ok = a === b;
  return <p className={`-mt-2 text-xs font-medium ${ok ? "text-green-700" : "text-red-600"}`} aria-live="polite">{ok ? t("✓ كلمتا المرور متطابقتان") : t("كلمتا المرور غير متطابقتين")}</p>;
}
