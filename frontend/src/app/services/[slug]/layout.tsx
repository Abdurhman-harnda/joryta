import type { Metadata } from "next";
import { SITE, getService } from "@/lib/server";
import { getT } from "@/lib/i18n-server";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const s = await getService(slug);
  if (!s) return {};
  const { t } = await getT();
  const name = t(s.serviceNameAr);
  const desc = (s.descriptionAr ? t(s.descriptionAr) : t("{0} — سعر يظهر فوراً وتجهيز خلال 24 ساعة.", [name])).slice(0, 160);
  return {
    title: `${name} | ${t("جوريتا")}`, description: desc, alternates: { canonical: `${SITE}/services/${slug}` },
    openGraph: { type: "website", title: name, description: desc, url: `${SITE}/services/${slug}` },
  };
}

export default function ServiceLayout({ children }: { children: React.ReactNode }) { return children; }
