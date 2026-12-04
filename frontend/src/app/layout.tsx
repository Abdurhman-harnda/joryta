import type { Metadata, Viewport } from "next";
import { Inter, Tajawal } from "next/font/google";
import "./globals.css";
import Providers from "./providers";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SearchPalette from "@/components/SearchPalette";
import FloatingWidgets from "@/components/FloatingWidgets";
import WelcomeOffer from "@/components/WelcomeOffer";
import MobileNav from "@/components/MobileNav";
import Splash from "@/components/Splash";
import FlyToCart from "@/components/FlyToCart";
import RouteProgress from "@/components/RouteProgress";
import { getT } from "@/lib/i18n-server";
import { THEME_SCRIPT } from "@/lib/theme";
import { dirOf } from "@/lib/translate";

// Fallback font; the Thmanyah files in /public/fonts take priority (see globals.css)
const tajawal = Tajawal({ subsets: ["arabic", "latin"], weight: ["400", "500", "700", "800"], variable: "--font-tajawal" });
// Latin font for the English UI (Arabic glyphs still come from Thmanyah / Tajawal)
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#b509af" }, { media: "(prefers-color-scheme: dark)", color: "#0f0b12" }],
  width: "device-width", initialScale: 1, viewportFit: "cover",
};

export async function generateMetadata(): Promise<Metadata> {
  const { t, lang } = await getT();
  const title = t("جوريتا | مطويات وتوزيعات وطباعة خلال 24 ساعة");
  const description = t("مطويات مدرسية جاهزة، توزيعات للمناسبات، وطباعة A4 وصور 10×15 مع توصيل في نفس اليوم داخل تبوك.");
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
    applicationName: t("جوريتا"),
    appleWebApp: { capable: true, title: t("جوريتا"), statusBarStyle: "default" },
    openGraph: { type: "website", locale: lang === "ar" ? "ar_SA" : "en_US", siteName: t("جوريتا"), title, description },
    icons: { icon: "/icon.svg", apple: "/icons/icon-192.png" },
    title, description,
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { lang, t } = await getT();
  return (
    <html lang={lang} dir={dirOf(lang)} className={`${tajawal.variable} ${inter.variable}`} suppressHydrationWarning>
      <head>
        {/* skip the splash on later page loads in the same session — runs before first paint */}
        <script dangerouslySetInnerHTML={{ __html: `try{if(sessionStorage.getItem("joryta_splash_seen")==="1")document.documentElement.classList.add("no-splash")}catch(e){}` }} />
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-white pb-16 text-neutral-950 md:pb-0">
        <Providers lang={lang}>
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-black focus:px-5 focus:py-2 focus:text-white">{t("تخطّي إلى المحتوى")}</a>
          <Splash />
          <RouteProgress />
          <Header />
          <main id="main" className="mx-auto max-w-6xl px-4 py-10 sm:px-6">{children}</main>
          <Footer />
          <SearchPalette />
          <FloatingWidgets />
          <WelcomeOffer />
          <MobileNav />
          <FlyToCart />
        </Providers>
      </body>
    </html>
  );
}
