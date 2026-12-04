"use client";
import { useI18n } from "@/lib/i18n";
import { useCurrency } from "@/lib/currency";
import { useEffect, useState } from "react";
import Link from "next/link";
import { assetUrl } from "@/lib/api";
import { readRecent, type RecentItem } from "@/lib/recent";
import SafeImg from "./SafeImg";

export default function RecentlyViewed({ excludeId, title }: { excludeId?: string; title?: string }) {
  const { t } = useI18n();
  title ??= t("شفتها قبل");
  const { money } = useCurrency();
  const [items, setItems] = useState<RecentItem[]>([]);
  useEffect(() => setItems(readRecent().filter((x) => x.id !== excludeId).slice(0, 6)), [excludeId]);
  if (!items.length) return null;
  return (
    <section>
      <h2 className="mb-4 text-xl font-extrabold">{title}</h2>
      <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
        {items.map((i) => (
          <Link key={i.id} href={`/products/${i.id}`} className="w-36 shrink-0 overflow-hidden rounded-2xl border border-neutral-200 bg-white transition hover:border-black">
            <div className="aspect-square bg-neutral-100"><SafeImg src={i.image ? assetUrl(i.image) : null} alt={t(i.title)} className="h-full w-full object-cover" /></div>
            <div className="p-2.5"><div className="line-clamp-1 text-sm font-semibold">{t(i.title)}</div><div className="text-xs font-bold text-brand-600">{money(i.price)}</div></div>
          </Link>
        ))}
      </div>
    </section>
  );
}
