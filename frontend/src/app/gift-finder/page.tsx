"use client";
import { useI18n } from "@/lib/i18n";
import { useCurrency } from "@/lib/currency";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import { api } from "@/lib/api";
import { useCart } from "@/lib/cart";
import { useToast } from "@/lib/toast";
import { btn, btnAccent, btnGhost, card, eyebrow } from "@/lib/ui";
import ProductCard from "@/components/ProductCard";
import Icon, { type IconName } from "@/components/Icons";

const OCCASIONS: { k: string; label: string; icon: IconName; words: string[] }[] = [
  { k: "teacher", label: "يوم المعلم", icon: "note", words: ["معلم", "معلمة", "مدرس"] },
  { k: "school", label: "مدرسة / فصل", icon: "pen", words: ["مدرس", "مطوي", "طالب"] },
  { k: "baby", label: "مولود", icon: "heart", words: ["مولود", "مواليد", "عائل"] },
  { k: "grad", label: "تخرج", icon: "sparkle", words: ["تخرج"] },
  { k: "national", label: "يوم وطني", icon: "party", words: ["وطني", "تأسيس"] },
  { k: "any", label: "مناسبة أخرى", icon: "gift", words: [] },
];
const COUNTS = [{ n: 10, l: "حتى 10" }, { n: 30, l: "20–30" }, { n: 60, l: "50–60" }, { n: 100, l: "100+" }];
const BUDGETS = [{ v: 5, l: "اقتصادي" }, { v: 15, l: "متوسط" }, { v: 40, l: "مميّز" }, { v: 9999, l: "بلا حد" }];

export default function GiftFinder() {
  const { t, tx } = useI18n();
  const { money } = useCurrency();
  const [step, setStep] = useState(0);
  const [occ, setOcc] = useState<string | null>(null);
  const [count, setCount] = useState<number | null>(null);
  const [budget, setBudget] = useState<number | null>(null);
  const { add } = useCart();
  const toast = useToast();
  const { data: products = [] } = useQuery({ queryKey: ["products"], queryFn: () => api.products() });

  const picks = useMemo(() => {
    if (!occ || !count || !budget) return [];
    const o = OCCASIONS.find((x) => x.k === occ)!;
    return products
      .map((p) => {
        const text = `${p.titleAr} ${p.categoryNameAr ?? ""}`;
        let s = 0;
        if (o.words.some((w) => text.includes(w))) s += 5;
        if (p.isFeatured) s += 1;
        if (p.basePrice <= budget) s += 3; else s -= 4;
        if (p.minOrderQuantity <= count) s += 1; else s -= 3;
        return { p, s };
      })
      .sort((a, b) => b.s - a.s).slice(0, 3).map((x) => x.p);
  }, [products, occ, count, budget]);

  const done = step >= 3;
  const reset = () => { setStep(0); setOcc(null); setCount(null); setBudget(null); };
  const qtyFor = (minQ: number) => Math.max(count ?? 1, minQ);

  const Choice = ({ on, onClick, children }: { on?: boolean; onClick: () => void; children: React.ReactNode }) => (
    <button onClick={onClick}
      className={`flex items-center gap-3 rounded-2xl border p-4 text-start font-semibold transition hover:-translate-y-0.5 hover:border-black ${on ? "border-brand-600 bg-brand-50 ring-2 ring-brand-600" : "border-neutral-200 bg-white"}`}>
      {children}
    </button>
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="text-center">
        <div className={eyebrow}>{t("مساعد الاختيار")}</div>
        <h1 className="text-3xl font-extrabold md:text-4xl">{t("محتار؟ خلّنا نختار لك ✨")}</h1>
        <p className="mt-2 text-neutral-500">{t("ثلاث أسئلة سريعة ونرشّح لك الأنسب مع التكلفة التقريبية.")}</p>
      </div>

      {!done && (
        <div className="flex justify-center gap-2" aria-label={t("الخطوة {0} من 3", [step + 1])}>
          {[0, 1, 2].map((i) => <span key={i} className={`h-1.5 w-16 rounded-full transition ${i <= step ? "bg-brand-600" : "bg-neutral-200"}`} />)}
        </div>
      )}

      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25 }}>
          {step === 0 && (
            <div className={`${card} space-y-4 p-6`}>
              <h2 className="text-xl font-bold">{t("ما المناسبة؟")}</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {OCCASIONS.map((o) => (
                  <Choice key={o.k} on={occ === o.k} onClick={() => { setOcc(o.k); setStep(1); }}>
                    <Icon name={o.icon} className="h-6 w-6 text-brand-600" />{t(o.label)}
                  </Choice>
                ))}
              </div>
            </div>
          )}
          {step === 1 && (
            <div className={`${card} space-y-4 p-6`}>
              <h2 className="text-xl font-bold">{t("كم عدد الأشخاص تقريباً؟")}</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {COUNTS.map((c) => <Choice key={c.n} on={count === c.n} onClick={() => { setCount(c.n); setStep(2); }}>{t(c.l)}</Choice>)}
              </div>
              <button onClick={() => setStep(0)} className="text-sm text-neutral-500 hover:text-black">{t("← رجوع")}</button>
            </div>
          )}
          {step === 2 && (
            <div className={`${card} space-y-4 p-6`}>
              <h2 className="text-xl font-bold">{t("ميزانيتك لكل توزيعة؟")}</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {BUDGETS.map((b) => <Choice key={b.v} on={budget === b.v} onClick={() => { setBudget(b.v); setStep(3); }}>{t(b.l)}{b.v < 9999 && ` (≤ ${money(b.v)})`}</Choice>)}
              </div>
              <button onClick={() => setStep(1)} className="text-sm text-neutral-500 hover:text-black">{t("← رجوع")}</button>
            </div>
          )}
          {done && (
            <div className="space-y-5">
              <h2 className="text-xl font-bold">{t("ترشيحاتنا لك")}</h2>
              {picks.length === 0 ? (
                <div className={`${card} p-8 text-center text-neutral-500`}>{t("ما لقينا تطابق دقيق — جرّب")} <Link href="/builder" className="font-bold text-brand-600">{t("جهّز توزيعتك")}</Link> {t("بنفسك.")}</div>
              ) : (
                <div className="grid gap-5 sm:grid-cols-3">
                  {picks.map((p) => {
                    const q = qtyFor(p.minOrderQuantity);
                    return (
                      <div key={p.id} className="space-y-2">
                        <ProductCard p={p} />
                        <div className="rounded-xl bg-neutral-50 p-3 text-center text-sm">
                          <div className="text-neutral-500">{q} × {money(p.basePrice)}</div>
                          <div className="font-extrabold">≈ {money(q * p.basePrice)}</div>
                          <button className={`${btn} mt-2 w-full !py-2`} onClick={() => {
                            add({ kind: "std", key: p.id, productId: p.id, title: p.titleAr, titleEn: p.titleEn, unitPrice: p.basePrice, quantity: q, minQty: p.minOrderQuantity, imageUrl: p.mainImageUrl });
                            toast(t("أُضيف {0} من «{1}» للسلة", [q, p.titleAr]), "ok", "/cart");
                          }}>{t("أضف الكمية للسلة")}</button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              <div className="flex flex-wrap justify-center gap-3">
                <Link href="/builder" className={btnAccent}>{t("أو صمّم توزيعتك بنفسك")}</Link>
                <button onClick={reset} className={btnGhost}>{t("ابدأ من جديد")}</button>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
