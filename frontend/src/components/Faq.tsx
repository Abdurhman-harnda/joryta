"use client";
import { useI18n } from "@/lib/i18n";
const FAQ: [string, string][] = [
  ["كم تستغرق الطباعة؟", "الطباعة العادية خلال 24 ساعة. إذا طلبت قبل موعد الإغلاق للطلبات الجاهزة نوصلها لك نفس اليوم داخل تبوك."],
  ["وش أنواع الورق المتوفرة؟", "ورق خفيف 80 جم وورق مقوى 160 جم، بالأبيض والأسود أو ملوّن. ونطبع صور 10×15."],
  ["هل أقدر أشوف التصميم قبل الطباعة؟", "إي، في بعض الطلبات نرسل لك معاينة رقمية وتبدأ الطباعة بعد اعتمادك لها."],
  ["هل عندكم تجليد حراري أو جلد أو سلك؟", "لا، حالياً ما نوفّر التجليد الحراري ولا الجلد ولا السلك."],
  ["وش المجسمات والمشاريع الجامعية؟", "تُنفَّذ بعد مراجعة الطلب والاتفاق على السعر. أرسل لنا فكرتك من صفحة «طلب خاص»."],
  ["كم رسوم التوصيل؟", "داخل تبوك نفس اليوم للطلبات الجاهزة. الشحن مجاني للطلبات من 300 ريال، وغير ذلك رسوم ثابتة تظهر لك قبل التأكيد."],
  ["كيف أدفع؟", "الدفع عند الاستلام أو تحويل بنكي، وقريباً مدى وبطاقات الائتمان."],
];
export default function Faq() {
  const { t } = useI18n();
  return (
    <div className="mx-auto max-w-3xl divide-y divide-neutral-200 rounded-3xl border border-neutral-200 bg-white">
      {FAQ.map(([q, a]) => (
        <details key={q} className="group px-6 py-4">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold">
            {t(q)}<span className="text-xl text-brand-600 transition group-open:rotate-45">+</span>
          </summary>
          <p className="mt-3 leading-8 text-neutral-600">{t(a)}</p>
        </details>
      ))}
    </div>
  );
}
