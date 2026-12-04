"use client";
import { useI18n } from "@/lib/i18n";
import { useCurrency } from "@/lib/currency";
import Link from "next/link";
import { useCart } from "@/lib/cart";
import Icon from "./Icons";

/** Home-page nudge when the visitor left items in their cart. */
export default function CartReminder() {
  const { t } = useI18n();
  const { money } = useCurrency();
  const { lines, ready, subtotal } = useCart();
  if (!ready || lines.length === 0) return null;
  const n = lines.reduce((s, l) => s + l.quantity, 0);
  return (
    <Link href="/cart" className="-mb-16 flex items-center gap-4 rounded-2xl border border-brand-600/30 bg-brand-50 p-4 transition hover:border-brand-600">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white"><Icon name="cart" className="h-5 w-5" /></span>
      <div className="min-w-0 flex-1">
        <div className="font-bold">{t("سلتك بانتظارك")}</div>
        <div className="truncate text-sm text-neutral-600">{t("{0} منتج ({1} قطعة) بقيمة {2} — كمّل طلبك قبل الإغلاق اليومي", [lines.length, n, money(subtotal)])}</div>
      </div>
      <Icon name="arrow" className="h-5 w-5 text-brand-600" />
    </Link>
  );
}
