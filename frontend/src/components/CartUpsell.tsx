"use client";
import { useI18n } from "@/lib/i18n";
import { useCurrency } from "@/lib/currency";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCart } from "@/lib/cart";
import ProductCard from "./ProductCard";
import { FREE_SHIPPING_THRESHOLD } from "@/lib/types";

/** "Add something small" — featured products not already in the cart. */
export default function CartUpsell({ title }: { title?: string }) {
  const { t } = useI18n();
  const { money } = useCurrency();
  const { lines, subtotal } = useCart();
  const q = useQuery({ queryKey: ["products", "featured"], queryFn: () => api.products({ featuredOnly: true }), staleTime: 60_000 });
  const inCart = new Set(lines.flatMap((l) => (l.kind === "std" ? [l.productId] : [])));
  const list = (q.data ?? []).filter((p) => !inCart.has(p.id)).slice(0, 4);
  if (!list.length) return null;
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  return (
    <section className="mt-14">
      <h2 className="mb-1 text-2xl font-extrabold">{title ?? t("ناسبك أيضاً")}</h2>
      {subtotal > 0 && remaining > 0 && <p className="mb-5 text-sm text-neutral-500">{t("باقي")} {money(remaining)} {t("وتحصل على شحن مجاني")}</p>}
      <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">{list.map((p) => <ProductCard key={p.id} p={p} />)}</div>
    </section>
  );
}
