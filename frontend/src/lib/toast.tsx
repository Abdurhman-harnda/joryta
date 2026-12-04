"use client";
import { createContext, ReactNode, useCallback, useContext, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import Icon from "@/components/Icons";
import { useI18n } from "./i18n";

type Kind = "ok" | "err";
const Ctx = createContext<(msg: string, kind?: Kind, href?: string) => void>(() => {});
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const { t: tr } = useI18n();
  const [items, setItems] = useState<{ id: number; msg: string; kind: Kind; href?: string }[]>([]);
  const push = useCallback((msg: string, kind: Kind = "ok", href?: string) => {
    const id = Date.now() + Math.random();
    setItems((p) => [...p.slice(-2), { id, msg, kind, href }]);
    setTimeout(() => setItems((p) => p.filter((x) => x.id !== id)), href ? 4500 : 3000);
  }, []);
  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[80] flex flex-col items-center gap-2 md:bottom-8">
        <AnimatePresence>
          {items.map((t) => (
            <motion.div key={t.id} initial={{ opacity: 0, y: 24, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12 }}
              className="pointer-events-auto flex items-center gap-3 rounded-full bg-black px-5 py-3 text-sm font-medium text-white shadow-2xl">
              <span className={`flex h-5 w-5 items-center justify-center rounded-full ${t.kind === "ok" ? "bg-brand-600" : "bg-red-500"}`}>
                <Icon name={t.kind === "ok" ? "check" : "x"} className="h-3 w-3" />
              </span>
              {t.msg}
              {t.href && <Link href={t.href} className="rounded-full bg-white px-3 py-1 text-xs font-bold text-black">{tr("عرض السلة")}</Link>}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  );
}
