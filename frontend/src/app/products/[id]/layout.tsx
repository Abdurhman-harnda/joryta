import type { Metadata } from "next";
import { SITE, abs, getProduct } from "@/lib/server";
import { getT } from "@/lib/i18n-server";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const p = await getProduct(id);
  if (!p) return {};
  const { t } = await getT();
  const title = t(p.titleAr);
  const desc = (p.descriptionAr ? t(p.descriptionAr) : t("{0} من جوريتا — طباعة خلال 24 ساعة وتوصيل نفس اليوم في تبوك.", [title])).slice(0, 160);
  const img = abs(p.images[0]?.imageUrl);
  return {
    title: `${title} | ${t("جوريتا")}`, description: desc, alternates: { canonical: `${SITE}/products/${id}` },
    openGraph: { type: "website", title, description: desc, url: `${SITE}/products/${id}`, images: img ? [{ url: img }] : undefined },
    twitter: { card: img ? "summary_large_image" : "summary", title, description: desc, images: img ? [img] : undefined },
  };
}

export default async function ProductLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await getProduct(id);
  const ld = p && {
    "@context": "https://schema.org", "@type": "Product", name: p.titleAr, description: p.descriptionAr ?? undefined,
    image: p.images.map((i) => abs(i.imageUrl)), url: `${SITE}/products/${id}`,
    offers: { "@type": "Offer", priceCurrency: "SAR", price: p.basePrice, availability: p.stockQuantity > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock" },
  };
  return (
    <>
      {ld && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />}
      {children}
    </>
  );
}
