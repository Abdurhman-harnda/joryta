"use client";
import { ReactNode, useEffect, useRef, useState } from "react";
import { animate, motion, useInView } from "motion/react";

const ease = [0.22, 1, 0.36, 1] as const;

export function Reveal({ children, delay = 0, y = 28, className }: { children: ReactNode; delay?: number; y?: number; className?: string }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.7, delay, ease }}>
      {children}
    </motion.div>
  );
}

export function CountUp({ to, className }: { to: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const c = animate(0, to, { duration: 1.6, ease, onUpdate: (v) => setN(Math.round(v)) });
    return () => c.stop();
  }, [inView, to]);
  return <span ref={ref} className={className}>{n}</span>;
}

/** Word-by-word headline reveal */
export function Words({ text, className = "" }: { text: string; className?: string }) {
  return (
    <>
      {text.split(" ").map((w, i) => (
        <span key={i} className="inline-block overflow-hidden pb-1 align-bottom">
          <motion.span className={`inline-block ${className}`} initial={{ y: "110%" }} animate={{ y: 0 }}
            transition={{ duration: 0.8, delay: 0.1 + i * 0.09, ease }}>
            {w}&nbsp;
          </motion.span>
        </span>
      ))}
    </>
  );
}

export function Marquee({ items }: { items: string[] }) {
  const row = [...items, ...items];
  return (
    <div className="marquee overflow-hidden border-y border-neutral-200 bg-white py-4" dir="ltr">
      <div className="marquee-track flex w-max items-center gap-10 whitespace-nowrap">
        {row.map((t, i) => (
          <span key={i} className="flex items-center gap-10 text-lg font-bold text-neutral-800">
            {t}<span className="h-2 w-2 rounded-full bg-brand-600" />
          </span>
        ))}
      </div>
    </div>
  );
}
