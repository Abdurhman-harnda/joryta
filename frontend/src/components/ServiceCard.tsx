"use client";
import { useI18n } from "@/lib/i18n";
import { useCurrency } from "@/lib/currency";
import { useState } from "react";
import Link from "next/link";
import Icon from "./Icons";
import OptionalImage from "./OptionalImage";

/** Uniform service card. Drop /public/images/services/<slug>.jpg (16:9) for a photo; otherwise a brand panel is shown. */
export default function ServiceCard({ href, slug, name, desc, price }: { href: string; slug: string; name: string; desc?: string | null; price: number }) {
  const { t } = useI18n();
  const { money } = useCurrency();
  const [photo, setPhoto] = useState(false);
  return (
    <Link href={href} className="group flex h-full flex-col overflow-hidden rounded-3xl border border-neutral-200 bg-white transition duration-300 hover:-translate-y-1 hover:border-brand-600 hover:shadow-2xl hover:shadow-brand-600/10">
      <div className="relative aspect-[16/9] overflow-hidden bg-gradient-to-br from-neutral-900 via-neutral-900 to-brand-700">
        {!photo && <div className="absolute inset-0 flex items-center justify-center text-white/80"><Icon name="printer" className="h-14 w-14" /></div>}
        <OptionalImage src={`/images/services/${slug}.jpg`} onState={setPhoto} className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-xl font-black leading-snug">{name}</h3>
        {desc && <p className="mt-2 line-clamp-2 text-sm leading-7 text-neutral-500">{desc}</p>}
        <div className="mt-auto flex items-center justify-between pt-5">
          <span className="text-sm text-neutral-500">{t("يبدأ من")} <b className="text-lg text-black">{money(price)}</b></span>
          <span className="flex items-center gap-1.5 text-sm font-bold text-brand-600">{t("اطبع الآن")} <Icon name="arrow" className="h-4 w-4 transition rtl:group-hover:-translate-x-1.5 ltr:group-hover:translate-x-1.5" /></span>
        </div>
      </div>
    </Link>
  );
}
