"use client";
import { useI18n } from "@/lib/i18n";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useAnimationControls } from "motion/react";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { useUI } from "@/lib/ui-state";
import { useWishlist } from "@/lib/wishlist";
import { isStaff } from "@/lib/roles";
import Logo from "./Logo";
import HeaderSearch from "./HeaderSearch";
import Preferences from "./Preferences";
import { BagIcon, HeartIcon, SearchIcon, UserIcon } from "./AnimatedIcons";

const ANNOUNCE = [
  "توصيل في نفس اليوم داخل تبوك",
  "طباعة خلال 24 ساعة",
  "شحن مجاني للطلبات من 300 ر.س",
];
const NAV = [
  { href: "/products", label: "المنتجات" },
  { href: "/builder", label: "جهّز توزيعتك" },
  { href: "/#services", label: "خدمات الطباعة" },
  { href: "/requests", label: "طلب خاص" },
];

function Badge({ n }: { n: number }) {
  return (
    <AnimatePresence>
      {n > 0 && (
        <motion.span key={n} initial={{ scale: 0.3, y: 6 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0 }} transition={{ type: "spring", stiffness: 520, damping: 14 }}
          className="absolute -end-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-600 px-1 text-[11px] font-bold text-white ring-2 ring-white">{n}</motion.span>
      )}
    </AnimatePresence>
  );
}

export default function Header() {
  const { t } = useI18n();
  const { user, logout } = useAuth();
  const { count } = useCart();
  const { ids } = useWishlist();
  const { setCartOpen, setSearchOpen } = useUI();
  const path = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [msg, setMsg] = useState(0);
  const bag = useAnimationControls();
  const prev = useRef(count);

  useEffect(() => {
    const f = () => setScrolled(window.scrollY > 8);
    f(); window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);
  useEffect(() => { const t = setInterval(() => setMsg((m) => (m + 1) % ANNOUNCE.length), 3500); return () => clearInterval(t); }, []);
  // jelly when something lands in the cart
  useEffect(() => {
    if (count > prev.current) bag.start({ scale: [1, 1.35, 0.85, 1.12, 1], rotate: [0, -12, 10, -5, 0], transition: { duration: 0.7, delay: 0.7 } });
    prev.current = count;
  }, [count, bag]);

  const iconBtn = "group relative flex h-11 w-11 items-center justify-center rounded-full text-neutral-800 transition-colors hover:bg-brand-50 hover:text-brand-600 focus-visible:outline-2 focus-visible:outline-brand-600";
  const active = (href: string) => (href.startsWith("/#") ? false : path.startsWith(href));
  const link = (on: boolean) => `relative py-1 text-sm font-medium transition-colors ${on ? "text-black" : "text-neutral-600 hover:text-black"}`;

  return (
    <>
      <div className="theme-fixed relative h-9 overflow-hidden bg-black text-xs text-white">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={msg} className="absolute inset-0 flex items-center justify-center gap-2" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -20, opacity: 0 }} transition={{ duration: 0.35 }}>
            <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-brand-500" />{t(ANNOUNCE[msg])}
          </motion.div>
        </AnimatePresence>
      </div>
      <header className={`sticky top-0 z-30 border-b bg-white/85 backdrop-blur-xl transition-all ${scrolled ? "border-neutral-200 shadow-sm" : "border-transparent"}`}>
        <div className={`mx-auto flex max-w-6xl items-center gap-4 px-4 transition-all sm:px-6 lg:gap-6 ${scrolled ? "py-2" : "py-3.5"}`}>
          <Link href="/" aria-label={t("جوريتا - الرئيسية")}><Logo className={`w-auto text-black transition-all ${scrolled ? "h-7" : "h-9"}`} /></Link>
          <nav className="hidden items-center gap-6 lg:flex">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className={link(active(n.href))}>
                {t(n.label)}
                {active(n.href) && <motion.span layoutId="nav-underline" className="absolute inset-x-0 -bottom-1 h-0.5 rounded-full bg-brand-600" />}
              </Link>
            ))}
            {user && <Link href="/orders" className={link(active("/orders"))}>{t("طلباتي")}{active("/orders") && <motion.span layoutId="nav-underline" className="absolute inset-x-0 -bottom-1 h-0.5 rounded-full bg-brand-600" />}</Link>}
            {isStaff(user) && <Link href="/admin" className={link(active("/admin"))}>{t("لوحة التحكم")}</Link>}
          </nav>

          <div className="flex flex-1 items-center justify-end gap-1 sm:gap-2">
            <HeaderSearch className="hidden md:flex" />
            <Preferences />
            <motion.button initial="rest" whileHover="hover" whileTap={{ scale: 0.9 }} onClick={() => setSearchOpen(true)} className={`${iconBtn} md:hidden`} aria-label={t("بحث")}><SearchIcon /></motion.button>
            <motion.div initial="rest" whileHover="hover" whileTap={{ scale: 0.9 }}>
              <Link href="/wishlist" className={iconBtn} aria-label={t("المفضلة ({0})", [ids.length])}><HeartIcon filled={false} /><Badge n={ids.length} /></Link>
            </motion.div>
            <motion.button initial="rest" whileHover="hover" whileTap={{ scale: 0.9 }} onClick={() => setCartOpen(true)} className={iconBtn} aria-label={t("السلة ({0})", [count])} data-cart-target>
              <motion.span animate={bag} className="flex"><BagIcon /></motion.span><Badge n={count} />
            </motion.button>
            {user ? (
              <div className="ms-1 flex items-center gap-2">
                <Link href="/account" aria-label={t("حسابي")} className="hidden h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-brand-100 to-brand-200 text-sm font-bold text-brand-700 transition hover:ring-2 hover:ring-brand-600 sm:flex">{user.fullName.trim()[0]}</Link>
                <button onClick={logout} className="hidden text-sm font-medium text-neutral-500 transition hover:text-black sm:block">{t("خروج")}</button>
              </div>
            ) : (
              <motion.div initial="rest" whileHover="hover" className="ms-1">
                <Link href="/login" className="hidden items-center gap-2 whitespace-nowrap rounded-full bg-black px-5 py-2.5 sm:flex text-sm font-semibold text-white transition hover:bg-brand-600">
                  <span className="hidden sm:block"><UserIcon className="h-5 w-5" /></span> {t("دخول")}
                </Link>
              </motion.div>
            )}
          </div>
        </div>
      </header>
    </>
  );
}
