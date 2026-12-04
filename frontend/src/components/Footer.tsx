"use client";
import { useI18n } from "@/lib/i18n";
import Link from "next/link";
import Logo from "./Logo";

const WA = process.env.NEXT_PUBLIC_WHATSAPP;

export default function Footer() {
  const { t } = useI18n();
  const l = "block text-neutral-400 transition hover:text-white";
  return (
    <footer className="theme-fixed mt-24 bg-black text-neutral-400">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo className="h-10 w-auto text-white" />
          <p className="mt-4 max-w-xs text-sm leading-7">{t("مطويات مدرسية، توزيعات للمناسبات، وطباعة خلال 24 ساعة مع توصيل في نفس اليوم داخل تبوك.")}</p>
          {WA && <a href={`https://wa.me/${WA}`} target="_blank" rel="noreferrer" className="mt-4 inline-block rounded-full border border-white/20 px-5 py-2 text-sm text-white transition hover:bg-white hover:text-black">{t("تواصل عبر واتساب")}</a>}
        </div>
        <div className="space-y-2.5 text-sm">
          <div className="mb-3 font-semibold text-white">{t("تسوّق")}</div>
          <Link href="/products" className={l}>{t("المنتجات")}</Link>
          <Link href="/builder" className={l}>{t("جهّز توزيعتك")}</Link>
          <Link href="/gift-finder" className={l}>{t("ساعدني أختار ✨")}</Link>
          <Link href="/#services" className={l}>{t("خدمات الطباعة")}</Link>
          <Link href="/wishlist" className={l}>{t("المفضلة")}</Link>
          <Link href="/requests" className={l}>{t("طلب خاص (مجسمات ومشاريع)")}</Link>
          <Link href="/cart" className={l}>{t("السلة")}</Link>
        </div>
        <div className="space-y-2.5 text-sm">
          <div className="mb-3 font-semibold text-white">{t("المساعدة")}</div>
          <Link href="/account" className={l}>{t("حسابي")}</Link>
          <Link href="/orders" className={l}>{t("طلباتي")}</Link>
          <Link href="/help" className={l}>{t("الأسئلة الشائعة")}</Link>
          <Link href="/policies" className={l}>{t("السياسات والشروط")}</Link>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-xs sm:px-6">
          <span>© {new Date().getFullYear()} {t("جوريتا — جميع الحقوق محفوظة")}</span>
          <span className="flex gap-2">{[t("الدفع عند الاستلام"), t("تحويل بنكي")].map((p) => <span key={p} className="rounded-md border border-white/15 px-2.5 py-1">{p}</span>)}</span>
        </div>
      </div>
    </footer>
  );
}
