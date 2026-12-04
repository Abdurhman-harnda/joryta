"use client";
import { useI18n } from "@/lib/i18n";
import Link from "next/link";
import { motion, useScroll, useTransform } from "motion/react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import ProductCard from "@/components/ProductCard";
import Icon, { type IconName } from "@/components/Icons";
import HeroVisual from "@/components/HeroVisual";
import ServiceCard from "@/components/ServiceCard";
import CatTile from "@/components/CatTile";
import Skeleton, { GridSkeleton } from "@/components/Skeleton";
import { Art } from "@/components/Media";
import { CountUp, Marquee, Reveal, Words } from "@/components/Motion";
import { btnAccent, btn, eyebrow } from "@/lib/ui";
import { serviceHref } from "@/lib/favors";
import DeliveryPromise from "@/components/DeliveryPromise";
import Faq from "@/components/Faq";
import RecentlyViewed from "@/components/RecentlyViewed";
import HowItWorks from "@/components/HowItWorks";
import CartReminder from "@/components/CartReminder";

const MARQUEE = ["مطويات مدرسية جاهزة", "توزيعات اليوم الوطني", "توزيعات تخرج ونجاح", "طباعة A4 ورق خفيف أو مقوى", "صور 10×15", "مجسمات ومشاريع", "توصيل نفس اليوم في تبوك"];
const TRUST: { icon: IconName; t: string; d: string }[] = [
  { icon: "clock", t: "طباعة خلال 24 ساعة", d: "نجهّز طلبك بسرعة دون التضحية بالجودة" },
  { icon: "truck", t: "توصيل في نفس اليوم", d: "داخل تبوك للطلبات الجاهزة" },
  { icon: "book", t: "مطويات لكل صف ومادة", d: "جاهزة للأمهات والمعلمات" },
  { icon: "cube", t: "مجسمات ومشاريع", d: "بطلب خاص بعد المراجعة والاتفاق" },
];
const CAT_ICON: Record<string, IconName> = { "national-occasions": "flag", "graduation-events": "grad", "school-brochures": "notebook", "family-occasions": "gift", "school-favors": "bag" };
const STEPS: { icon: IconName; t: string; d: string }[] = [
  { icon: "palette", t: "اختر وأضف للسلة", d: "مطوية جاهزة أو توزيعات، أو ارفع ملفك واختر الورق واللون ويظهر السعر مباشرة." },
  { icon: "printer", t: "نطبع خلال 24 ساعة", d: "نجهّز طلبك ونراجع الجودة، وقد نرسل لك معاينة عند الحاجة." },
  { icon: "truck", t: "توصيل لباب بيتك", d: "في نفس اليوم داخل تبوك، وشحن لبقية المدن." },
];

export default function Home() {
  const { t, tx } = useI18n();
  const featured = useQuery({ queryKey: ["products", "featured"], queryFn: () => api.products({ featuredOnly: true }) });
  const services = useQuery({ queryKey: ["services"], queryFn: api.services });
  const cats = useQuery({ queryKey: ["categories"], queryFn: api.categories });
  const { scrollY } = useScroll();
  const y1 = useTransform(scrollY, [0, 600], [0, -70]);
  const y2 = useTransform(scrollY, [0, 600], [0, 50]);

  return (
    <div className="flex flex-col gap-28">
      <CartReminder />
      {/* HERO */}
      <section className="relative -mt-4 grid items-center gap-10 lg:grid-cols-2 lg:gap-6">
        <div className="pointer-events-none absolute -start-32 -top-20 h-[28rem] w-[28rem] rounded-full bg-brand-600/10 blur-3xl" />
        <div className="relative">
          <motion.span initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-4 py-1.5 text-xs font-bold text-brand-700">
            <Icon name="clock" className="h-4 w-4" /> {t("طباعة خلال 24 ساعة • توصيل نفس اليوم في تبوك")}
          </motion.span>
          <h1 className="mt-6 text-5xl font-black leading-[1.3] tracking-tight sm:text-7xl">
            <Words text={t("مطويات وتوزيعات")} /><br />
            <Words text={t("وطباعة")} /> <span className="text-brand-600"><Words text={t("بسرعة")} /></span>
          </h1>
          <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }}
            className="mt-6 max-w-md text-lg leading-8 text-neutral-600">
            {t("مطويات مدرسية جاهزة تختارها للمادة والصف، وتوزيعات للمدارس والمناسبات، وطباعة A4 وصور 10×15 بسعر يظهر لك فوراً.")}
          </motion.p>
          <DeliveryPromise className="mt-6 max-w-md" />
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.85 }} className="mt-6 flex flex-wrap gap-3">
            <Link href="/products" className={btnAccent}>{t("تسوّق الآن")} <Icon name="arrow" className="h-4 w-4" /></Link>
            <Link href="/#services" className={btn}>{t("اطبع ملفاتك")}</Link>
            <Link href="/gift-finder" className="inline-flex items-center gap-1 rounded-full border border-brand-600/40 px-5 py-3 text-sm font-semibold text-brand-600 transition hover:bg-brand-50">{t("ساعدني أختار ✨")}</Link>
          </motion.div>
        </div>

        <motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.9, delay: 0.2 }} className="relative mx-auto w-full max-w-md">
          <HeroVisual />
          <motion.div style={{ y: y1 }} className="absolute -start-6 top-12 w-60 rounded-2xl border border-white/60 bg-white/90 p-4 shadow-2xl backdrop-blur">
            <div className="flex items-center justify-between text-sm"><b>{t("طباعة A4")}</b><span className="text-xs text-neutral-400">{t("مثال")}</span></div>
            <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
              {[t("ورق مقوى 160جم"), t("ملوّن"), t("50 نسخة")].map((c) => <span key={c} className="rounded-full bg-brand-50 px-2.5 py-1 text-brand-700">{c}</span>)}
            </div>
            <div className="mt-3 flex items-end justify-between border-t border-dashed pt-3"><span className="text-xs text-neutral-500">{t("الإجمالي")}</span><span className="text-2xl font-black text-brand-600">125.00</span></div>
          </motion.div>
          <motion.div style={{ y: y2 }} className="absolute -end-4 bottom-10 flex items-center gap-2 rounded-2xl bg-black px-4 py-3 text-sm font-bold text-white shadow-2xl">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-600"><Icon name="check" className="h-3.5 w-3.5" /></span> {t("جاهز للتوصيل")}
          </motion.div>
        </motion.div>
      </section>

      <div className="-mx-4 -my-12 sm:-mx-6"><Marquee items={MARQUEE.map((m) => t(m))} /></div>

      {/* TRUST + FACTS */}
      <section>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {TRUST.map((x, i) => (
            <Reveal key={x.t} delay={i * 0.08}>
              <div className="flex h-full items-start gap-3 rounded-2xl bg-neutral-50 p-5 transition hover:bg-brand-50">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-brand-600 shadow-sm"><Icon name={x.icon} className="h-6 w-6" /></span>
                <div><div className="font-bold">{t(x.t)}</div><div className="mt-0.5 text-xs leading-5 text-neutral-500">{t(x.d)}</div></div>
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal className="mt-4 grid grid-cols-3 divide-x divide-x-reverse divide-neutral-200 rounded-2xl border border-neutral-200 py-6 text-center">
          {[{ n: 24, l: t("ساعة — مدة الطباعة") }, { n: 300, l: t("ر.س — شحن مجاني فوقها") }, { n: 3, l: t("خطوات فقط للطلب") }].map((s) => (
            <div key={s.l}><CountUp to={s.n} className="text-4xl font-black text-brand-600 sm:text-5xl" /><div className="mt-1 text-xs text-neutral-500 sm:text-sm">{t(s.l)}</div></div>
          ))}
        </Reveal>
      </section>

      {/* FAVOR BUILDER */}
      <Reveal>
        <section className="grid items-center gap-8 overflow-hidden rounded-[2rem] border border-neutral-200 bg-gradient-to-br from-brand-50 via-white to-neutral-50 p-6 sm:p-10 md:grid-cols-2">
          <div>
            <div className={eyebrow}>{t("جديد")}</div>
            <h2 className="mt-2 text-3xl font-black sm:text-4xl">{t("جهّز توزيعتك بنفسك")}</h2>
            <p className="mt-3 leading-8 text-neutral-600">{t("اختر بالصور: التغليف، وش داخله (مسبحة، مبخرة، قلم، عود…)، والكرت — وكم تبي من كل نوع. والسعر يطلع لك مباشرة.")}</p>
            <div className="mt-6 flex flex-wrap gap-3"><Link href="/builder" className={btnAccent}>{t("ابدأ الحين")} <Icon name="arrow" className="h-4 w-4" /></Link></div>
          </div>
          <motion.div whileHover={{ rotate: -2, scale: 1.02 }} className="mx-auto w-full max-w-sm overflow-hidden rounded-3xl shadow-2xl shadow-brand-600/20">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/favors/bags-row.jpg" alt={t("توزيعات يوم المعلم")} className="h-full w-full object-cover" />
          </motion.div>
        </section>
      </Reveal>

      {/* CATEGORIES */}
      {cats.data && cats.data.length > 0 && (
        <section>
          <Reveal><div className={eyebrow}>{t("تسوّق حسب التصنيف")}</div><h2 className="mb-8 mt-2 text-4xl font-black">{t("ماذا تحتاج اليوم؟")}</h2></Reveal>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {cats.data.map((c, i) => {
              return (
                <Reveal key={c.id} delay={i * 0.07}>
                  <CatTile href={`/products?category=${c.id}`} slug={c.slug} name={tx(c.nameAr, c.nameEn)} icon={CAT_ICON[c.slug] ?? "tag"} i={i} />
                </Reveal>
              );
            })}
          </div>
        </section>
      )}

      {/* SERVICES BENTO */}
      <section id="services" className="scroll-mt-28">
        <Reveal><div className={eyebrow}>{t("اطبع ملفاتك")}</div><h2 className="mb-10 mt-2 text-4xl font-black">{t("ارفع الملف واختر الورق، والسعر يظهر فوراً")}</h2></Reveal>
        {services.isLoading && <div className="grid gap-5 lg:grid-cols-3"><Skeleton className="h-72" /><Skeleton className="h-72" /><Skeleton className="h-72" /></div>}
        {services.isError && <p className="text-red-600">{t("تعذر تحميل الخدمات. تأكد من تشغيل الخادم.")}</p>}
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {services.data?.map((s, i) => (
            <Reveal key={s.id} delay={i * 0.1}>
              <ServiceCard href={serviceHref(s.serviceSlug)} slug={s.serviceSlug} name={t(s.serviceNameAr)} desc={s.descriptionAr ? t(s.descriptionAr) : null} price={s.basePrice} />
            </Reveal>
          ))}
        </div>
      </section>

      {/* SPECIAL REQUESTS */}
      <Reveal>
        <section className="relative overflow-hidden rounded-[2rem] bg-black px-6 py-14 text-white sm:px-12">
          <Art />
          <div className="relative grid items-center gap-8 md:grid-cols-[1fr_auto]">
            <div>
              <div className="text-xs font-bold tracking-wide text-brand-500">{t("طلبات خاصة")}</div>
              <h2 className="mt-2 text-3xl font-black sm:text-4xl">{t("مجسمات ومشاريع؟ أرسل لنا فكرتك")}</h2>
              <p className="mt-3 max-w-xl leading-8 text-neutral-300">{t("نراجع طلبك أولاً ونرد عليك بالقبول والسعر قبل أي تنفيذ — مناسب للمجسمات والمشاريع الجامعية والأعمال التي تحتاج اتفاقاً مسبقاً.")}</p>
            </div>
            <Link href="/requests" className={`${btnAccent} !px-8 !py-4 !text-base`}>{t("أرسل طلبك")} <Icon name="arrow" className="h-5 w-5" /></Link>
          </div>
        </section>
      </Reveal>

      {/* STEPS */}
      <section>
        <Reveal><div className={eyebrow}>{t("كيف يعمل؟")}</div><h2 className="mb-10 mt-2 text-4xl font-black">{t("ثلاث خطوات فقط")}</h2></Reveal>
        <div className="relative grid gap-6 md:grid-cols-3">
          <motion.div initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ duration: 1.4, ease: "easeOut" }}
            className="absolute inset-x-[16%] top-12 hidden h-0.5 rtl:origin-right ltr:origin-left bg-gradient-to-l ltr:bg-gradient-to-r from-brand-600 to-brand-200 md:block" />
          {STEPS.map((s, i) => (
            <Reveal key={s.t} delay={i * 0.15}>
              <div className="relative rounded-3xl border border-neutral-200 bg-white p-7 text-center transition hover:-translate-y-1 hover:shadow-xl">
                <span className="relative z-10 mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-black text-white ring-8 ring-white"><Icon name={s.icon} className="h-8 w-8" /></span>
                <div className="mt-4 text-sm font-black text-brand-600">0{i + 1}</div>
                <div className="mt-1 text-xl font-bold">{t(s.t)}</div>
                <p className="mt-2 text-sm leading-7 text-neutral-500">{t(s.d)}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* FEATURED */}
      <section>
        <Reveal className="mb-10 flex items-end justify-between">
          <div><div className={eyebrow}>{t("الأكثر طلباً")}</div><h2 className="mt-2 text-4xl font-black">{t("منتجات مميزة")}</h2></div>
          <Link href="/products" className="flex items-center gap-1 text-sm font-bold hover:text-brand-600">{t("عرض الكل")} <Icon name="arrow" className="h-4 w-4" /></Link>
        </Reveal>
        {featured.isLoading && <GridSkeleton />}
        {featured.data?.length === 0 && <p className="text-neutral-500">{t("لا توجد منتجات مميزة حالياً.")}</p>}
        <div className="-mx-4 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6">
          {featured.data?.map((p, i) => (
            <Reveal key={p.id} delay={i * 0.06} className="w-64 shrink-0 snap-start"><ProductCard p={p} /></Reveal>
          ))}
        </div>
      </section>

      <HowItWorks />

      <RecentlyViewed />

      {/* FAQ */}
      <section>
        <Reveal><div className={eyebrow}>{t("أسئلة شائعة")}</div><h2 className="mb-8 mt-2 text-4xl font-black">{t("عندك سؤال؟")}</h2></Reveal>
        <Faq />
      </section>

      {/* CTA */}
      <Reveal>
        <section className="relative overflow-hidden rounded-[2rem] px-8 py-20 text-center text-white">
          <Art />
          <h2 className="relative text-4xl font-black sm:text-5xl">{t("جاهز تطلب؟")}</h2>
          <p className="relative mx-auto mt-4 max-w-md text-neutral-300">{t("اختر منتجك أو ارفع ملفك، ونطبعه خلال 24 ساعة ونوصله لك.")}</p>
          <Link href="/products" className={`${btnAccent} relative mt-8 !px-8 !py-4 !text-base`}>{t("ابدأ التسوق")} <Icon name="arrow" className="h-5 w-5" /></Link>
        </section>
      </Reveal>
    </div>
  );
}
