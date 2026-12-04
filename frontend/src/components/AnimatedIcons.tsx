"use client";
import { motion, AnimatePresence, type Variants } from "motion/react";

/**
 * Hand-drawn animated icons. Put them inside a motion element that has
 * `initial="rest" whileHover="hover" whileTap="tap"` — the variants below propagate down.
 */
const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;

// ───── Search ─────
export function SearchIcon({ className = "h-6 w-6" }: { className?: string }) {
  const lens: Variants = { rest: { scale: 1, x: 0, y: 0 }, hover: { scale: 1.12, x: -1, y: -1, transition: { type: "spring", stiffness: 400, damping: 12 } } };
  const handle: Variants = { rest: { pathLength: 1, x: 0, y: 0 }, hover: { x: 1.2, y: 1.2, transition: { type: "spring", stiffness: 400, damping: 12 } } };
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <motion.circle cx="10.5" cy="10.5" r="6.5" variants={lens} {...stroke} />
      <motion.path d="M15.5 15.5L20.5 20.5" variants={handle} {...stroke} strokeWidth={2.2} />
      <motion.path d="M8 9.5a3 3 0 0 1 2.5-2" variants={{ rest: { opacity: 0.3 }, hover: { opacity: 1 } }} {...stroke} strokeWidth={1.4} stroke="#b509af" />
    </svg>
  );
}

// ───── Heart (outline → filled with burst) ─────
const HEART = "M12 20.5s-7.5-4.6-9.3-9.4C1.5 7.8 3.6 4.5 6.9 4.5c2 0 3.5 1.1 5.1 3 1.6-1.9 3.1-3 5.1-3 3.3 0 5.4 3.300 4.200 6.600C19.500 15.900 12 20.500 12 20.500z";
export function HeartIcon({ filled = false, className = "h-6 w-6" }: { filled?: boolean; className?: string }) {
  const beat: Variants = {
    rest: { scale: 1 },
    hover: { scale: [1, 1.2, 1, 1.15, 1], transition: { duration: 0.9, repeat: Infinity, repeatDelay: 0.2 } },
    tap: { scale: 0.8 },
  };
  return (
    <svg viewBox="0 0 24 24" className={`overflow-visible ${className}`} aria-hidden>
      <motion.g variants={beat} style={{ transformBox: "fill-box", transformOrigin: "center" }}>
        <motion.path d={HEART} {...stroke} animate={{ fill: filled ? "#b509af" : "rgba(181,9,175,0)", stroke: filled ? "#b509af" : "currentColor" }} transition={{ duration: 0.25 }} />
      </motion.g>
      <AnimatePresence>
        {filled && (
          <g key="burst">
            {Array.from({ length: 8 }).map((_, i) => {
              const a = (i / 8) * Math.PI * 2;
              return (
                <motion.circle key={i} cx="12" cy="12" r="1.3" fill={i % 2 ? "#b509af" : "#cf27c8"}
                  initial={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                  animate={{ opacity: 0, x: Math.cos(a) * 11, y: Math.sin(a) * 11, scale: 0.3 }}
                  transition={{ duration: 0.6, ease: "easeOut" }} />
              );
            })}
          </g>
        )}
      </AnimatePresence>
    </svg>
  );
}

// ───── Bag / cart ─────
export function BagIcon({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`overflow-visible ${className}`} aria-hidden>
      <motion.path d="M8 8V6.5a4 4 0 0 1 8 0V8" {...stroke}
        variants={{ rest: { y: 0 }, hover: { y: -2.2, transition: { type: "spring", stiffness: 500, damping: 10 } } }} />
      <motion.path d="M4.5 8h15l-1.1 11.2a1.8 1.8 0 0 1-1.8 1.6H7.4a1.8 1.8 0 0 1-1.8-1.6L4.5 8z" {...stroke}
        variants={{ rest: { rotate: 0 }, hover: { rotate: [0, -4, 4, -2, 0], transition: { duration: 0.5 } } }}
        style={{ transformBox: "fill-box", transformOrigin: "50% 0%" }} />
      <motion.path d="M9.2 12.2c.4 1.6 1.4 2.4 2.8 2.4s2.4-.8 2.8-2.4" {...stroke} stroke="#b509af"
        variants={{ rest: { pathLength: 0.5, opacity: 0.6 }, hover: { pathLength: 1, opacity: 1 } }} />
    </svg>
  );
}

// ───── Person ─────
export function UserIcon({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <motion.circle cx="12" cy="8" r="3.8" {...stroke} variants={{ rest: { y: 0 }, hover: { y: -1.5 } }} />
      <motion.path d="M4.5 20.5c.6-3.6 3.6-5.5 7.5-5.5s6.9 1.9 7.5 5.5" {...stroke} variants={{ rest: { pathLength: 1 }, hover: { pathLength: [0, 1], transition: { duration: 0.5 } } }} />
    </svg>
  );
}

// ───── Home / grid (mobile nav) ─────
export function HomeIcon({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <motion.path d="M3.5 11.2L12 4l8.5 7.2V19a1.5 1.5 0 0 1-1.5 1.5h-4v-5.5h-6v5.5H5A1.5 1.5 0 0 1 3.500 19v-7.800z" {...stroke}
        variants={{ rest: { y: 0 }, hover: { y: -1.5 } }} />
    </svg>
  );
}
export function GridIcon({ className = "h-6 w-6" }: { className?: string }) {
  const sq = (x: number, y: number, d: number) => (
    <motion.rect x={x} y={y} width="7" height="7" rx="1.800" {...stroke} variants={{ rest: { scale: 1 }, hover: { scale: [1, 0.8, 1], transition: { delay: d, duration: 0.4 } } }} style={{ transformBox: "fill-box", transformOrigin: "center" }} />
  );
  return <svg viewBox="0 0 24 24" className={className} aria-hidden>{sq(3.5, 3.5, 0)}{sq(13.5, 3.5, 0.08)}{sq(3.5, 13.5, 0.16)}{sq(13.5, 13.5, 0.24)}</svg>;
}
