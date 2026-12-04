"use client";
import { useI18n } from "@/lib/i18n";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { useUI } from "@/lib/ui-state";
import { BagIcon, GridIcon, HomeIcon, SearchIcon, UserIcon } from "./AnimatedIcons";

export default function MobileNav() {
  const { t } = useI18n();
  const path = usePathname();
  const { user } = useAuth();
  const { count } = useCart();
  const { setCartOpen, setSearchOpen } = useUI();
  const cls = (on: boolean) => `relative flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium transition-colors ${on ? "text-brand-600" : "text-neutral-500"}`;
  const tab = (href: string, icon: React.ReactNode, label: string, on: boolean) => (
    <motion.div className="flex flex-1" initial="rest" whileTap="hover" whileHover="hover">
      <Link href={href} className={cls(on)}>
        {on && <motion.span layoutId="mnav" className="absolute inset-x-5 top-0 h-0.5 rounded-full bg-brand-600" />}
        {icon}{label}
      </Link>
    </motion.div>
  );
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-neutral-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
      {tab("/", <HomeIcon />, t("الرئيسية"), path === "/")}
      {tab("/products", <GridIcon />, t("المنتجات"), path.startsWith("/products"))}
      <motion.div className="flex flex-1" initial="rest" whileTap="hover">
        <button onClick={() => setSearchOpen(true)} className={cls(false)}><SearchIcon />{t("بحث")}</button>
      </motion.div>
      <motion.div className="flex flex-1" initial="rest" whileTap="hover">
        <button onClick={() => setCartOpen(true)} className={cls(false)} data-cart-target>
          <BagIcon />{t("السلة")}
          {count > 0 && <motion.span key={count} initial={{ scale: 0.3 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 14 }}
            className="absolute end-1/4 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-600 px-1 text-[10px] font-bold text-white">{count}</motion.span>}
        </button>
      </motion.div>
      {tab(user ? "/orders" : "/login", <UserIcon />, user ? t("طلباتي") : t("دخول"), path.startsWith("/orders") || path === "/login")}
    </nav>
  );
}
