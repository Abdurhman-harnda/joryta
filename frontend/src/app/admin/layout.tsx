"use client";
import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { isAdmin as checkAdmin, isStaff as checkStaff } from "@/lib/roles";
import Skeleton from "@/components/Skeleton";
import AdminBell from "@/components/AdminBell";

const NAV = [
  { href: "/admin", label: "لوحة المعلومات", adminOnly: false },
  { href: "/admin/board", label: "لوحة التشغيل", adminOnly: false },
  { href: "/admin/orders", label: "الطلبات", adminOnly: false },
  { href: "/admin/requests", label: "الطلبات الخاصة", adminOnly: false },
  { href: "/admin/customers", label: "العملاء", adminOnly: true },
  { href: "/admin/coupons", label: "الخصومات", adminOnly: true },
  { href: "/admin/reviews", label: "التقييمات", adminOnly: true },
  { href: "/admin/products", label: "المنتجات", adminOnly: true },
  { href: "/admin/categories", label: "التصنيفات", adminOnly: true },
  { href: "/admin/services", label: "خدمات الطباعة", adminOnly: true },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const path = usePathname();
  const isStaff = checkStaff(user);
  const isAdmin = checkAdmin(user);

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace("/login?next=/admin");
    else if (!isStaff) router.replace("/");
  }, [loading, user, isStaff, router]);

  if (loading || !isStaff) return <Skeleton className="h-96" />;

  return (
    <div dir="rtl" lang="ar" className="grid min-w-0 gap-5 lg:grid-cols-[14rem_1fr] lg:gap-8">
      <aside className="h-fit min-w-0 rounded-2xl border border-neutral-200 bg-white p-3 lg:sticky lg:top-24">
        <div className="mb-2 px-3 pt-2 text-xs font-bold text-brand-600">{isAdmin ? "مدير النظام" : "مشغّل الطباعة"}</div>
        <nav className="flex gap-1 overflow-x-auto lg:flex-col">
          {NAV.filter((n) => isAdmin || !n.adminOnly).map((n) => {
            const on = n.href === "/admin" ? path === n.href : path.startsWith(n.href);
            return (
              <Link key={n.href} href={n.href}
                className={`whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-medium transition ${on ? "bg-black text-white" : "text-neutral-600 hover:bg-neutral-100"}`}>
                {n.label}
              </Link>
            );
          })}
        </nav>
      </aside>
      <section className="min-w-0"><div className="mb-5 flex justify-end"><AdminBell /></div>{children}</section>
    </div>
  );
}
