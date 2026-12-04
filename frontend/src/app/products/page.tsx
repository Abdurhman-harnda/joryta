"use client";
import { useI18n } from "@/lib/i18n";
import { useCurrency } from "@/lib/currency";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import ProductCard from "@/components/ProductCard";
import Icon from "@/components/Icons";
import { GridSkeleton } from "@/components/Skeleton";
import { Reveal } from "@/components/Motion";
import { eyebrow, input } from "@/lib/ui";

const norm = (s: string) => s.toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").trim();
const SORTS = [
  { v: "default", l: "الافتراضي" }, { v: "featured", l: "المميز أولاً" },
  { v: "priceAsc", l: "السعر: الأقل أولاً" }, { v: "priceDesc", l: "السعر: الأعلى أولاً" },
];

export default function Products() {
  const { t, tx } = useI18n();
  const { money } = useCurrency();
  const [cat, setCat] = useState<number | undefined>();
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("default");
  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [featuredOnly, setFeaturedOnly] = useState(false);
  useEffect(() => { const c = new URLSearchParams(window.location.search).get("category"); if (c) setCat(Number(c)); }, []);

  const cats = useQuery({ queryKey: ["categories"], queryFn: api.categories });
  const products = useQuery({ queryKey: ["products", cat], queryFn: () => api.products({ categoryId: cat }) });
  const top = Math.max(10, Math.ceil(Math.max(0, ...(products.data ?? []).map((p) => p.basePrice))));
  const limit = maxPrice ?? top;

  const list = useMemo(() => {
    const nq = norm(q);
    let r = (products.data ?? []).filter((p) =>
      (!nq || norm(`${p.titleAr} ${p.titleEn ?? ""} ${p.categoryNameAr ?? ""}`).includes(nq)) && p.basePrice <= limit && (!featuredOnly || p.isFeatured));
    if (sort === "priceAsc") r = [...r].sort((a, b) => a.basePrice - b.basePrice);
    if (sort === "priceDesc") r = [...r].sort((a, b) => b.basePrice - a.basePrice);
    if (sort === "featured") r = [...r].sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
    return r;
  }, [products.data, q, sort, limit, featuredOnly]);

  const pill = (on: boolean) => `shrink-0 rounded-full border px-5 py-2 text-sm font-medium transition ${on ? "border-black bg-black text-white" : "border-neutral-200 bg-white text-neutral-700 hover:border-black"}`;
  const filtered = q || featuredOnly || maxPrice !== null;

  return (
    <div>
      <div className={eyebrow}>{t("المتجر")}</div>
      <h1 className="mb-6 mt-1 text-3xl font-extrabold">{t("المنتجات")}</h1>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Icon name="search" className="pointer-events-none absolute start-4 top-1/2 h-5 w-5 -translate-y-1/2 text-neutral-400" />
          <input className={`${input} !ps-12`} placeholder={t("ابحث في المنتجات…")} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className={`${input} sm:!w-56`} value={sort} onChange={(e) => setSort(e.target.value)} aria-label={t("الترتيب")}>
          {SORTS.map((s) => <option key={s.v} value={s.v}>{t(s.l)}</option>)}
        </select>
      </div>
      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1">
        <button className={pill(cat === undefined)} onClick={() => setCat(undefined)}>{t("الكل")}</button>
        {cats.data?.map((c) => <button key={c.id} className={pill(cat === c.id)} onClick={() => setCat(c.id)}>{tx(c.nameAr, c.nameEn)}</button>)}
      </div>
      <div className="mb-6 flex flex-wrap items-center gap-x-8 gap-y-3 rounded-2xl bg-neutral-50 p-4 text-sm">
        <label className="flex items-center gap-3">
          <span className="text-neutral-500">{t("السعر حتى")}</span>
          <input type="range" min={0} max={top} step={1} value={limit} onChange={(e) => setMaxPrice(Number(e.target.value))} className="w-40 accent-[#b509af]" />
          <b className="w-24">{money(limit)}</b>
        </label>
        <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-[#b509af]" checked={featuredOnly} onChange={(e) => setFeaturedOnly(e.target.checked)} /> {t("المميز فقط")}</label>
        {filtered && <button className="font-bold text-brand-600" onClick={() => { setQ(""); setMaxPrice(null); setFeaturedOnly(false); }}>{t("مسح الفلاتر")}</button>}
        {!products.isLoading && <span className="ms-auto text-neutral-500">{t("{0} منتج", [list.length])}</span>}
      </div>
      {products.isLoading && <GridSkeleton n={8} />}
      {products.isError && <p className="text-red-600">{t("تعذر تحميل المنتجات.")}</p>}
      {!products.isLoading && list.length === 0 && <div className="rounded-2xl bg-neutral-50 py-16 text-center text-neutral-500">{t("لا توجد منتجات مطابقة للفلاتر الحالية.")}</div>}
      <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
        {list.map((p, i) => <Reveal key={p.id} delay={Math.min(i, 8) * 0.04}><ProductCard p={p} /></Reveal>)}
      </div>
    </div>
  );
}
