"use client";
import { useI18n } from "@/lib/i18n";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useWishlist } from "@/lib/wishlist";
import ProductCard from "@/components/ProductCard";
import Icon from "@/components/Icons";
import { GridSkeleton } from "@/components/Skeleton";
import { btn } from "@/lib/ui";

export default function Wishlist() {
  const { t } = useI18n();
  const { ids, ready } = useWishlist();
  const products = useQuery({ queryKey: ["products", "all"], queryFn: () => api.products() });
  const list = (products.data ?? []).filter((p) => ids.includes(p.id));

  return (
    <div>
      <h1 className="mb-6 text-3xl font-extrabold">{t("المفضلة")}</h1>
      {(!ready || products.isLoading) && <GridSkeleton n={4} />}
      {ready && !products.isLoading && list.length === 0 && (
        <div className="mx-auto max-w-sm py-16 text-center">
          <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-brand-50 text-brand-600"><Icon name="heart" className="h-9 w-9" /></span>
          <p className="mt-5 text-neutral-500">{t("لم تضف أي منتج للمفضلة بعد. اضغط على القلب في أي منتج لحفظه هنا.")}</p>
          <Link href="/products" className={`${btn} mt-6`}>{t("تصفح المنتجات")}</Link>
        </div>
      )}
      <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
        {list.map((p) => <ProductCard key={p.id} p={p} />)}
      </div>
    </div>
  );
}
