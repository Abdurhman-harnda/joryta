"use client";
import { useI18n } from "@/lib/i18n";
import { useState } from "react";
import Link from "next/link";
import Icon, { type IconName } from "./Icons";
import OptionalImage from "./OptionalImage";

/** Category card. Drop /public/images/categories/<slug>.jpg to give it a photo background. */
export default function CatTile({ href, slug, name, icon, i }: { href: string; slug: string; name: string; icon: IconName; i: number }) {
  const { t } = useI18n();
  const [photo, setPhoto] = useState(false);
  const dark = photo || i % 3 === 0;
  const tone = photo ? "bg-black text-white" : i % 3 === 0 ? "bg-black text-white" : i % 3 === 1 ? "bg-brand-50 text-black" : "bg-neutral-100 text-black";
  return (
    <Link href={href} className={`group relative flex h-44 flex-col justify-between overflow-hidden rounded-3xl p-5 transition duration-300 hover:-translate-y-1 hover:shadow-xl ${tone}`}>
      <OptionalImage src={`/images/categories/${slug}.jpg`} onState={setPhoto} className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-110" />
      {photo && <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />}
      {!photo && <span className={`absolute -bottom-6 -start-2 select-none text-8xl font-black ${dark ? "text-white/10" : "text-black/5"}`}>{String(i + 1).padStart(2, "0")}</span>}
      <Icon name={icon} className={`relative h-8 w-8 ${dark ? "text-brand-500" : "text-brand-600"}`} />
      <div className="relative"><div className="font-bold leading-snug">{name}</div><div className="mt-1 flex items-center gap-1 text-xs opacity-80">{t("تصفح")} <Icon name="arrow" className="h-3 w-3 transition rtl:group-hover:-translate-x-1 ltr:group-hover:translate-x-1" /></div></div>
    </Link>
  );
}
