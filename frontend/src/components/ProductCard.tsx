"use client";
import { useI18n } from "@/lib/i18n";
import { useCurrency } from "@/lib/currency";
import Link from "next/link";
import { assetUrl } from "@/lib/api";
import { useCart } from "@/lib/cart";
import { useToast } from "@/lib/toast";
import { cardHover } from "@/lib/ui";
import { flyToCart } from "@/lib/fly";
import type { ProductListItem } from "@/lib/types";
import SafeImg from "./SafeImg";
import HeartButton from "./HeartButton";
import Icon from "./Icons";

export default function ProductCard({ p }: { p: ProductListItem }) {
  const { t, tx } = useI18n();
  const { money } = useCurrency();
  const { add } = useCart();
  const toast = useToast();
  const quickAdd = (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    add({ kind: "std", key: p.id, productId: p.id, title: p.titleAr, titleEn: p.titleEn, unitPrice: p.basePrice, quantity: p.minOrderQuantity, minQty: p.minOrderQuantity, imageUrl: p.mainImageUrl });
    flyToCart(e.currentTarget, p.mainImageUrl ? assetUrl(p.mainImageUrl) : null);
    toast(t("أُضيف «{0}» إلى السلة", [p.titleAr]));
  };
  return (
    <div className="group relative">
      <Link href={`/products/${p.id}`} className={`${cardHover} block overflow-hidden`}>
        <div className="relative aspect-[4/5] overflow-hidden bg-neutral-100">
          <SafeImg src={p.mainImageUrl ? assetUrl(p.mainImageUrl) : null} alt={tx(p.titleAr, p.titleEn)}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
          {p.isFeatured && <span className="absolute start-3 top-3 rounded-full bg-brand-600 px-3 py-1 text-xs font-semibold text-white">{t("مميز")}</span>}
        </div>
        <div className="space-y-1 p-4">
          {p.categoryNameAr && <div className="text-xs text-neutral-500">{t(p.categoryNameAr)}</div>}
          <div className="line-clamp-2 font-semibold leading-snug">{tx(p.titleAr, p.titleEn)}</div>
          <div className="flex items-baseline justify-between pt-1">
            <span className="text-lg font-extrabold">{money(p.basePrice)}</span>
            {p.minOrderQuantity > 1 && <span className="text-xs text-neutral-400">{t("أقل كمية")} {p.minOrderQuantity}</span>}
          </div>
        </div>
      </Link>
      <HeartButton id={p.id} className="absolute end-3 top-3 z-10" />
      <div className="pointer-events-none absolute inset-x-0 top-0 aspect-[4/5]">
        <button onClick={quickAdd}
          className="pointer-events-auto absolute inset-x-3 bottom-3 flex items-center justify-center gap-2 rounded-full bg-black py-2.5 text-sm font-semibold text-white shadow-xl transition duration-300 hover:bg-brand-600 md:translate-y-3 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100">
          <Icon name="cart" className="h-4 w-4" /> {t("أضف للسلة")}
        </button>
      </div>
    </div>
  );
}
