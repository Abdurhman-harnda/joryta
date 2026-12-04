"use client";
import { useEffect, useState } from "react";

const COLORS = ["#b509af", "#000000", "#e879f9", "#f5d0fe", "#a3a3a3"];

/** One-shot CSS confetti burst (no canvas, no deps). Respects reduced motion. */
export default function Confetti({ count = 60 }: { count?: number }) {
  const [on, setOn] = useState(true);
  const [bits] = useState(() =>
    Array.from({ length: count }, (_, i) => ({
      id: i, left: Math.random() * 100, delay: Math.random() * 0.6, dur: 2.2 + Math.random() * 1.8,
      size: 6 + Math.random() * 8, rot: Math.random() * 360, color: COLORS[i % COLORS.length], round: i % 3 === 0,
    })));
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setOn(false); return; }
    const t = setTimeout(() => setOn(false), 5000);
    return () => clearTimeout(t);
  }, []);
  if (!on) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[80] overflow-hidden">
      <style>{`@keyframes jfall{0%{transform:translateY(-10vh) rotate(0)}100%{transform:translateY(110vh) rotate(720deg);opacity:.9}}`}</style>
      {bits.map((b) => (
        <span key={b.id} style={{
          position: "absolute", top: 0, left: `${b.left}%`, width: b.size, height: b.round ? b.size : b.size * 0.5,
          background: b.color, borderRadius: b.round ? "50%" : 2, transform: `rotate(${b.rot}deg)`,
          animation: `jfall ${b.dur}s ${b.delay}s cubic-bezier(.3,.6,.4,1) both`,
        }} />
      ))}
    </div>
  );
}
