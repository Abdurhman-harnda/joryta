"use client";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import type { FlyDetail } from "@/lib/fly";

interface Flight extends FlyDetail { id: number; tx: number; ty: number }

/** A little product bubble that arcs from the "add" button to the visible cart icon. */
export default function FlyToCart() {
  const [flights, setFlights] = useState<Flight[]>([]);
  useEffect(() => {
    let n = 0;
    const on = (e: Event) => {
      const d = (e as CustomEvent<FlyDetail>).detail;
      const target = Array.from(document.querySelectorAll("[data-cart-target]")).find((el) => el.getBoundingClientRect().width > 0);
      if (!target) return;
      const r = target.getBoundingClientRect();
      setFlights((f) => [...f, { ...d, id: ++n, tx: r.left + r.width / 2, ty: r.top + r.height / 2 }]);
    };
    window.addEventListener("joryta:fly", on);
    return () => window.removeEventListener("joryta:fly", on);
  }, []);

  return (
    <>
      {flights.map((f) => {
        const mx = (f.x + f.tx) / 2, my = Math.min(f.y, f.ty) - 120;
        return (
          <motion.div key={f.id} className="pointer-events-none fixed left-0 top-0 z-[90] -ml-6 -mt-6 h-12 w-12 overflow-hidden rounded-full border-2 border-white bg-brand-600 shadow-xl"
            initial={{ x: f.x, y: f.y, scale: 1, opacity: 1 }}
            animate={{ x: [f.x, mx, f.tx], y: [f.y, my, f.ty], scale: [1, 0.85, 0.3], opacity: [1, 1, 0.4] }}
            transition={{ duration: 0.85, ease: "easeInOut" }}
            onAnimationComplete={() => setFlights((x) => x.filter((i) => i.id !== f.id))}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {f.src ? <img src={f.src} alt="" className="h-full w-full object-cover" /> : null}
          </motion.div>
        );
      })}
    </>
  );
}
