"use client";
import { useI18n } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AnimatedLogo } from "./Logo";

const KEY = "joryta_splash_seen";

/**
 * Brand splash. Rendered on the server so the very first paint is already branded (no white flash),
 * plays once per browser session, and is skipped on later page loads (an inline script in <head>
 * adds `no-splash` to <html> before paint, see layout.tsx).
 */
export default function Splash() {
  const { t } = useI18n();
  const [show, setShow] = useState(true);
  useEffect(() => {
    let seen = false;
    try { seen = sessionStorage.getItem(KEY) === "1"; } catch { /* private mode */ }
    // the flag is written only when the splash finishes (React StrictMode runs this effect twice in dev)
    const t = setTimeout(() => { try { sessionStorage.setItem(KEY, "1"); } catch { /* ignore */ } setShow(false); }, seen ? 0 : 3800);
    return () => clearTimeout(t);
  }, []);

  return (
    <AnimatePresence>
      {show && (
        <motion.div id="splash" key="splash" className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-white"
          exit={{ clipPath: "inset(0 0 100% 0)", transition: { duration: 0.75, ease: [0.76, 0, 0.24, 1] } }}
          initial={{ clipPath: "inset(0 0 0% 0)" }}>
          <motion.div className="absolute h-[34rem] w-[34rem] rounded-full bg-brand-600/10 blur-3xl"
            animate={{ scale: [0.8, 1.15, 0.8] }} transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }} />
          <div className="relative flex flex-col items-center gap-8">
            <AnimatedLogo className="h-20 w-auto text-black sm:h-28" />
            <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.6, duration: 0.8 }}
              className="text-sm font-medium tracking-wide text-neutral-500">{t("مطويات • توزيعات • طباعة خلال 24 ساعة")}</motion.p>
            <div className="h-1 w-40 overflow-hidden rounded-full bg-neutral-100">
              <motion.div className="h-full rounded-full bg-brand-600" initial={{ width: "0%" }} animate={{ width: "100%" }} transition={{ duration: 3.2, ease: "easeInOut" }} />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
