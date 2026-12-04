"use client";
import { ReactNode, useState } from "react";
import { motion } from "motion/react";

/** Animated black/magenta artwork. Used when a video/image file is missing. */
export function Art({ className = "" }: { className?: string }) {
  return (
    <div className={`absolute inset-0 overflow-hidden bg-neutral-950 ${className}`}>
      <motion.div className="absolute -top-20 start-0 h-80 w-80 rounded-full bg-brand-600/60 blur-3xl"
        animate={{ x: [0, 60, 0], y: [0, 40, 0] }} transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }} />
      <motion.div className="absolute -bottom-24 end-0 h-72 w-72 rounded-full bg-brand-500/40 blur-3xl"
        animate={{ x: [0, -50, 0], y: [0, -30, 0] }} transition={{ duration: 11, repeat: Infinity, ease: "easeInOut" }} />
      <div className="absolute inset-0 opacity-[.15]" style={{ backgroundImage: "linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)", backgroundSize: "40px 40px" }} />
      {[0, 1, 2].map((i) => (
        <motion.div key={i} className="absolute h-40 w-28 rounded-xl border border-white/20 bg-white/10 backdrop-blur-sm"
          style={{ top: `${18 + i * 22}%`, insetInlineStart: `${20 + i * 22}%` }}
          animate={{ y: [0, -14, 0], rotate: [i * 6 - 6, i * 6 - 2, i * 6 - 6] }}
          transition={{ duration: 5 + i, repeat: Infinity, ease: "easeInOut", delay: i * 0.4 }} />
      ))}
    </div>
  );
}

export function PromoVideo({ src, poster, className = "", children }: { src: string; poster?: string; className?: string; children?: ReactNode }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className={`relative overflow-hidden ${className}`}>
      {failed ? <Art /> : (
        <video src={src} poster={poster} autoPlay muted loop playsInline preload="metadata"
          onError={() => setFailed(true)} className="absolute inset-0 h-full w-full object-cover" />
      )}
      {children}
    </div>
  );
}
