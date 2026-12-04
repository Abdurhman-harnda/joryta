"use client";
import { useI18n } from "@/lib/i18n";
import Icon, { type IconName } from "./Icons";
import { Reveal } from "./Motion";

const STEPS: { icon: IconName; t: string; d: string }[] = [
  { icon: "grid", t: "اختر أو صمّم", d: "منتج جاهز، أو ارفع ملفك، أو جهّز توزيعتك خطوة بخطوة." },
  { icon: "tag", t: "السعر يظهر فوراً", d: "بدون مفاجآت — تشوف التكلفة قبل ما تطلب." },
  { icon: "printer", t: "نطبع خلال 24 ساعة", d: "ورق خفيف أو مقوى، وصور 10×15 بجودة عالية." },
  { icon: "truck", t: "يوصلك نفس اليوم", d: "داخل تبوك، وشحن للمدن الأخرى." },
];

export default function HowItWorks() {
  const { t } = useI18n();
  return (
    <section>
      <Reveal><div className="text-xs font-semibold tracking-wide text-brand-600">{t("كيف نشتغل")}</div><h2 className="mb-8 mt-2 text-4xl font-black">{t("أربع خطوات وتوصلك")}</h2></Reveal>
      <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((s, i) => (
          <Reveal key={s.t} delay={i * 0.07}>
            <li className="relative h-full rounded-2xl border border-neutral-200 bg-white p-6 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-neutral-200/70">
              <span className="absolute end-5 top-4 text-5xl font-black text-neutral-100">{i + 1}</span>
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-black text-white"><Icon name={s.icon} className="h-6 w-6" /></span>
              <h3 className="mt-4 font-bold">{t(s.t)}</h3>
              <p className="mt-1 text-sm leading-6 text-neutral-500">{t(s.d)}</p>
            </li>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}
