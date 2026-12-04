"use client";
import { useI18n } from "@/lib/i18n";
import { useCurrency } from "@/lib/currency";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api, assetUrl } from "@/lib/api";
import { useCart } from "@/lib/cart";
import { useToast } from "@/lib/toast";
import SafeImg from "@/components/SafeImg";
import Stepper from "@/components/Stepper";
import Icon from "@/components/Icons";
import HeartButton from "@/components/HeartButton";
import Skeleton from "@/components/Skeleton";
import PickTile from "@/components/PickTile";
import DeliveryPromise from "@/components/DeliveryPromise";
import RecentlyViewed from "@/components/RecentlyViewed";
import Reviews from "@/components/Reviews";
import ImageGallery from "@/components/ImageGallery";
import { pushRecent } from "@/lib/recent";
import ProductCard from "@/components/ProductCard";
import { btnAccent, btnGhost, input, waLink } from "@/lib/ui";
import { flyToCart } from "@/lib/fly";
import type { ProductOption } from "@/lib/types";

export default function ProductPage() {
  const { t, tx } = useI18n();
  const { money } = useCurrency();
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { add } = useCart();
  const toast = useToast();
  const { data: p, isLoading, isError } = useQuery({ queryKey: ["product", id], queryFn: () => api.product(id) });
  const [qty, setQty] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const addBtn = useRef<HTMLButtonElement>(null);
  const optsQ = useQuery({ queryKey: ["product-options", id], queryFn: () => api.productOptions(id), staleTime: 30_000 });
  const [sel, setSel] = useState<Record<string, number[]>>({});
  const groups = useMemo(() => {
    const m = new Map<string, ProductOption[]>();
    (optsQ.data ?? []).forEach((o) => m.set(o.groupKey, [...(m.get(o.groupKey) ?? []), o]));
    return [...m.values()];
  }, [optsQ.data]);
  // preselect the default of every required "pick one" group
  useEffect(() => {
    if (!groups.length) return;
    setSel((s) => {
      const n = { ...s };
      for (const g of groups) if (g[0].isRequired && !n[g[0].groupKey]?.length) { const d = g.find((o) => o.isDefault) ?? g[0]; n[g[0].groupKey] = [d.id]; }
      return n;
    });
  }, [groups]);
  const pickedIds = useMemo(() => Object.values(sel).flat().sort((a, b) => a - b), [sel]);
  const picked = (optsQ.data ?? []).filter((o) => pickedIds.includes(o.id));
  const toggle = (g: ProductOption[], o: ProductOption) => setSel((s) => {
    const cur = s[o.groupKey] ?? [];
    if (g[0].selectionType === "single") return { ...s, [o.groupKey]: cur[0] === o.id && !g[0].isRequired ? [] : [o.id] };
    return { ...s, [o.groupKey]: cur.includes(o.id) ? cur.filter((x) => x !== o.id) : [...cur, o.id] };
  });
  const related = useQuery({ queryKey: ["products", p?.categoryId ?? null], queryFn: () => api.products({ categoryId: p!.categoryId! }), enabled: !!p?.categoryId });

  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    if (!p) return;
    pushRecent({ id: p.id, title: p.titleAr, image: p.images[0]?.imageUrl ?? null, price: p.basePrice });
    const el = addBtn.current;
    if (!el) return;
    // show the sticky buy bar only after the real button scrolled out of view (mobile)
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, [p]);

  if (isLoading) return <div className="grid gap-10 md:grid-cols-2"><Skeleton className="aspect-square" /><Skeleton className="h-96" /></div>;
  if (isError || !p) return <p className="text-red-600">{t("المنتج غير موجود.")}</p>;

  const quantity = qty ?? p.minOrderQuantity;
  const unit = p.basePrice + picked.reduce((a, o) => a + o.priceModifier, 0);
  const out = p.stockQuantity < p.minOrderQuantity;
  const addToCart = (open = true) => {
    add({ kind: "std", key: `${p.id}:${pickedIds.join(",")}`, productId: p.id, title: p.titleAr, titleEn: p.titleEn, unitPrice: unit, quantity, minQty: p.minOrderQuantity,
      imageUrl: p.images[0]?.imageUrl, note: note.trim() || null, optionIds: pickedIds, optionLabels: picked.map((o) => o.labelAr) });
    if (open) {
      flyToCart(addBtn.current, p.images[0] ? assetUrl(p.images[0].imageUrl) : null);
      toast(t("تمت الإضافة إلى السلة"), "ok", "/cart");
    }
  };
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: p.titleAr, url });
      else { await navigator.clipboard.writeText(url); toast(t("تم نسخ الرابط")); }
    } catch { /* cancelled */ }
  };
  const ask = waLink(`مرحباً جوريتا، أستفسر عن: ${p.titleAr}`);

  return (
    <div>
      <nav className="mb-6 text-sm text-neutral-500">
        <Link href="/products" className="hover:text-black">{t("المنتجات")}</Link>
        {p.categoryNameAr && <> <span className="mx-1">/</span> {t(p.categoryNameAr)}</>}
      </nav>
      <div className="grid gap-10 md:grid-cols-2">
        <ImageGallery images={p.images} alt={tx(p.titleAr, p.titleEn)} overlay={<HeartButton id={p.id} className="absolute end-4 top-4" />} />

        <div className="space-y-6">
          <div>
            {p.isFeatured && <span className="mb-3 inline-block rounded-full bg-brand-600 px-3 py-1 text-xs font-semibold text-white">{t("مميز")}</span>}
            <h1 className="text-3xl font-extrabold leading-snug">{tx(p.titleAr, p.titleEn)}</h1>
            {p.titleEn && <div className="mt-1 text-sm text-neutral-400" dir="ltr">{p.titleEn}</div>}
          </div>
          <div className="text-4xl font-extrabold text-brand-600">{money(unit)}{unit !== p.basePrice && <span className="ms-2 text-base font-medium text-neutral-400">{t("(الأساس")} {money(p.basePrice)})</span>}</div>
          {p.descriptionAr && <p className="leading-8 text-neutral-600">{t(p.descriptionAr)}</p>}
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-full bg-neutral-100 px-3 py-1.5">{t("أقل كمية:")} {p.minOrderQuantity}</span>
            <span className={`rounded-full px-3 py-1.5 ${out ? "bg-red-50 text-red-600" : p.stockQuantity <= 10 ? "bg-brand-50 text-brand-700" : "bg-neutral-100"}`}>
              {out ? t("غير متوفر") : p.stockQuantity <= 10 ? t("باقي {0} فقط", [p.stockQuantity]) : t("متوفر: {0}", [p.stockQuantity])}
            </span>
          </div>
          {groups.map((g) => {
            const f = g[0];
            return (
              <section key={f.groupKey} className="space-y-3 border-t border-neutral-100 pt-5">
                <div className="flex items-baseline justify-between">
                  <h2 className="font-extrabold">{t(f.groupLabelAr)}</h2>
                  <span className="text-xs text-neutral-400">{f.selectionType === "multi" ? t("اختر أكثر من شي إذا تبي") : f.isRequired ? t("اختر واحداً") : t("اختياري")}</span>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {g.map((o) => (
                    <PickTile key={o.id} compact label={o.labelAr} price={o.priceModifier} img={o.imageUrl ? assetUrl(o.imageUrl) : null}
                      multi={f.selectionType === "multi"} on={(sel[f.groupKey] ?? []).includes(o.id)} onClick={() => toggle(g, o)} />
                  ))}
                </div>
              </section>
            );
          })}
          <label className="block space-y-1.5 border-t border-neutral-100 pt-6 text-sm">
            <span className="font-medium">{t("ملاحظات الطلب")} <span className="text-neutral-400">{t("(اختياري)")}</span></span>
            <textarea className={input} rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)}
              placeholder={t("مثال: الاسم أو العبارة على التوزيعة، المناسبة، الصف والمادة…")} />
          </label>
          {(() => {
            const m = p.minOrderQuantity, cap = Math.max(p.stockQuantity, m);
            const chips = Array.from(new Set([m, m * 2, m * 5, m * 10])).filter((n) => n <= cap).slice(0, 4);
            return chips.length > 1 ? (
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="text-neutral-500">{t("كميات شائعة:")}</span>
                {chips.map((n) => (
                  <button key={n} onClick={() => setQty(n)}
                    className={`rounded-full border px-4 py-1.5 font-semibold transition ${quantity === n ? "border-brand-600 bg-brand-50 text-brand-700" : "border-neutral-200 hover:border-black"}`}>
                    {n} <span className="text-xs font-normal text-neutral-400">· {money(unit * n)}</span>
                  </button>
                ))}
              </div>
            ) : null;
          })()}
          <div className="flex flex-wrap items-center gap-3">
            <Stepper value={quantity} min={p.minOrderQuantity} max={Math.max(p.stockQuantity, p.minOrderQuantity)} onChange={setQty} />
            <button ref={addBtn} className={btnAccent} disabled={out} onClick={() => addToCart()}>{t("أضف إلى السلة —")} {money(unit * quantity)}</button>
            <button className={btnGhost} disabled={out} onClick={() => { addToCart(false); router.push("/cart"); }}>{t("اشترِ الآن")}</button>
          </div>
          <DeliveryPromise />
          <ul className="grid gap-3 rounded-2xl bg-neutral-50 p-5 text-sm">
            <li className="flex items-center gap-3"><Icon name="truck" className="h-5 w-5 text-brand-600" /> {t("شحن مجاني للطلبات من 300 ر.س")}</li>
            <li className="flex items-center gap-3"><Icon name="pin" className="h-5 w-5 text-brand-600" /> {t("توصيل في نفس اليوم داخل تبوك")}</li>
            <li className="flex items-center gap-3"><Icon name="shield" className="h-5 w-5 text-brand-600" /> {t("جودة مضمونة")}</li>
          </ul>
          <div className="flex flex-wrap gap-2 text-sm">
            <button onClick={share} className="flex items-center gap-2 rounded-full border border-neutral-200 px-4 py-2 transition hover:border-black"><Icon name="share" className="h-4 w-4" /> {t("مشاركة")}</button>
            {ask && <a href={ask} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-full border border-neutral-200 px-4 py-2 transition hover:border-black"><Icon name="whatsapp" className="h-4 w-4" /> {t("اسأل عن المنتج")}</a>}
          </div>
        </div>
      </div>
      {stuck && !out && (
        <div className="fixed inset-x-0 bottom-16 z-30 border-t border-neutral-200 bg-white px-4 py-3 shadow-[0_-8px_24px_rgba(0,0,0,.08)] md:hidden">
          <div className="mx-auto flex max-w-lg items-center gap-3">
            <div className="min-w-0 flex-1"><div className="truncate text-xs text-neutral-500">{tx(p.titleAr, p.titleEn)} × {quantity}</div><div className="text-lg font-black text-brand-600">{money(unit * quantity)}</div></div>
            <button className={`${btnAccent} !px-6`} onClick={() => addToCart()}>{t("أضف للسلة")}</button>
          </div>
        </div>
      )}
      <Reviews productId={p.id} />
      <div className="mt-16"><RecentlyViewed excludeId={p.id} /></div>
      {(related.data ?? []).filter((r) => r.id !== p.id).length > 0 && (
        <section className="mt-20">
          <h2 className="mb-6 text-2xl font-extrabold">{t("منتجات مشابهة")}</h2>
          <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
            {(related.data ?? []).filter((r) => r.id !== p.id).slice(0, 4).map((r) => <ProductCard key={r.id} p={r} />)}
          </div>
        </section>
      )}
    </div>
  );
}
