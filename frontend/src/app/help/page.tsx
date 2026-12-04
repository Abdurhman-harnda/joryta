"use client";
import { useI18n } from "@/lib/i18n";
import Link from "next/link";

const FAQ = [
  { q: "ماذا تبيعون؟", a: "مطويات مدرسية جاهزة لمواد وصفوف محددة، وتوزيعات للمدارس والعائلات والمناسبات (اليوم الوطني، التخرج، المواليد…)، وخدمات طباعة A4 وصور 10×15." },
  { q: "كم تستغرق الطباعة؟", a: "نجهّز الطلبات خلال 24 ساعة، وقد تختلف المدة للكميات الكبيرة أو الأعمال الخاصة، وسنبلغك بذلك." },
  { q: "هل يوجد توصيل في نفس اليوم؟", a: "نعم، داخل تبوك للطلبات الجاهزة. وبقية المدن بالشحن." },
  { q: "ما أنواع الورق المتاحة؟", a: "في طباعة A4: ورق خفيف 80 جم أو ورق مقوى 160 جم، أبيض وأسود أو ملوّن. وصور 10×15 على ورق الصور." },
  { q: "هل توفرون تجليداً أو تغليفاً حرارياً؟", a: "لا يتوفر حالياً التغليف الحراري أو التجليد بالجلد أو السلك." },
  { q: "هل تنفذون مجسمات أو مشاريع جامعية؟", a: "نعم بطلب خاص: أرسل التفاصيل من صفحة «طلب خاص»، ونراجعها ونرد عليك بالقبول والسعر قبل أي تنفيذ." },
  { q: "كيف أطلب خدمة طباعة؟", a: "اختر الخدمة، حدّد الورق واللون والكمية فيظهر السعر فوراً، ثم ارفع ملفك (PDF أو صورة أو ZIP) وأضف الطلب إلى السلة." },
  { q: "ما هي أنواع الملفات المقبولة؟", a: "PDF وJPG وPNG وZIP، بحجم أقصاه 50 ميغابايت للملف الواحد." },
  { q: "كم تكلفة الشحن؟", a: "الشحن مجاني للطلبات من 300 ر.س، وأقل من ذلك تكلفته 25 ر.س." },
  { q: "ما طرق الدفع المتاحة؟", a: "حالياً: الدفع عند الاستلام، والتحويل البنكي (نتواصل معك لإرسال بيانات الحساب). الدفع بالبطاقة قريباً." },
  { q: "هل يمكن إلغاء الطلب؟", a: "نعم، قبل بدء التجهيز يمكنك إلغاء الطلب من صفحة الطلب. بعد بدء التنفيذ تواصل معنا عبر واتساب." },
  { q: "كيف أتابع طلبي؟", a: "من صفحة «طلباتي» ترى حالة كل طلب في شريط المتابعة." },
];

export default function Help() {
  const { t } = useI18n();
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-extrabold">{t("الأسئلة الشائعة")}</h1>
      <div className="mt-8 space-y-3">
        {FAQ.map((f) => (
          <details key={f.q} className="group rounded-2xl border border-neutral-200 bg-white p-5 open:border-brand-600 open:shadow-lg open:shadow-brand-600/5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold">
              {t(f.q)}<span className="text-xl text-brand-600 transition group-open:rotate-45">+</span>
            </summary>
            <p className="mt-3 leading-8 text-neutral-600">{t(f.a)}</p>
          </details>
        ))}
      </div>
      <p className="mt-8 text-center text-sm text-neutral-500">{t("لم تجد إجابتك؟")} <Link href="/requests" className="font-bold text-brand-600">{t("أرسل طلباً خاصاً")}</Link> {t("أو تواصل معنا عبر واتساب. ·")} <Link href="/policies" className="font-bold text-brand-600">{t("السياسات")}</Link></p>
    </div>
  );
}
