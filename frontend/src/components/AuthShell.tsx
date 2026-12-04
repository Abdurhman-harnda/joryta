"use client";
import { useI18n } from "@/lib/i18n";
import { ReactNode } from "react";
import Logo from "./Logo";

export default function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  const { t } = useI18n();
  return (
    <div className="mx-auto grid max-w-4xl overflow-hidden rounded-3xl border border-neutral-200 bg-white shadow-xl shadow-neutral-200/60 md:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-black p-10 text-white md:flex">
        <div className="absolute -bottom-20 -start-20 h-72 w-72 rounded-full bg-brand-600/50 blur-3xl" />
        <Logo className="relative h-10 w-auto self-start text-white" />
        <div className="relative">
          <h2 className="text-3xl font-extrabold leading-snug">{t("من الفكرة إلى الطباعة،")}<br />{t("بخطوات بسيطة.")}</h2>
          <p className="mt-3 text-sm leading-7 text-neutral-400">{t("سعر فوري، معاينة قبل الطباعة، وشحن سريع لباب بيتك.")}</p>
        </div>
      </div>
      <div className="p-8 sm:p-10">
        <h1 className="text-2xl font-extrabold">{title}</h1>
        <p className="mb-6 mt-1 text-sm text-neutral-500">{subtitle}</p>
        {children}
      </div>
    </div>
  );
}
