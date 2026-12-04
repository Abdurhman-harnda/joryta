"use client";
import type { SVGProps } from "react";
import { motion } from "motion/react";

const PATHS: [string, string][] = [
  ["translate(0 0)", "M244,0C276,0 293,17 293,49L293,189C208,189 185,198 185,264L185,756L45,756L45,234C45,69 145,0 244,0Z"],
  ["translate(245 0)", "M48,189C17,189 0,172 0,141L0,0C35,0 95,11 136,46L167,166C188,32 266,0 352,0C384,0 401,17 401,49L401,189C339,189 302,197 302,261L302,364L162,364L162,241C162,227 162,214 163,202C128,192 93,189 48,189ZM150,444L225,520L300,444L391,536L300,627L225,552L150,627L59,536L150,444Z"],
  ["translate(598 0)", "M0,0C185,0 326,104 279,354L257,468L111,440L142,268C154,200 134,189 49,189C17,189 0,172 0,140L0,0ZM59,-254L134,-178L209,-254L300,-162L209,-71L134,-146L59,-71L-32,-162L59,-254Z"],
  ["translate(1046 0)", "M60,389C91,254 112,169 112,96C112,-11 66,-75 -73,-75L-112,-75L-112,-240L-42,-240C173,-240 243,-88 243,95C243,200 220,307 192,423L60,389Z"],
  ["translate(1319 0)", "M95,-287C351,-287 450,-145 480,0L514,0C546,0 563,17 563,49L563,189L488,189C468,353 377,450 249,450C129,450 30,364 30,206C30,65 109,0 195,0L350,0C316,-69 238,-122 81,-122L44,-122L44,-287L95,-287ZM140,233C140,264 183,285 225,285C275,285 330,255 357,189L234,189C188,189 140,200 140,233Z"],
  ["translate(1834 0)", "M219,325C261,325 306,296 359,264C259,213 171,189 49,189C17,189 0,172 0,140L0,0C284,0 318,184 565,184L658,184L658,318L615,318C440,318 374,490 217,490C100,490 53,394 30,332L135,271C153,295 176,325 219,325Z"],
];

/** Joryta wordmark. Colour follows the text colour: className="text-black" or "text-white". */
export default function Logo({ className = "h-9 w-auto text-black", ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 269 2492 1072.02" role="img" aria-label="جوريتا" fill="currentColor" className={className} {...rest}>
      <g transform="translate(0 1025) scale(1 -1)">
        {PATHS.map(([t, d], i) => <path key={i} transform={t} d={d} />)}
        <rect x="2005.35" y="-275.15" width="197.3" height="197.3" fill="#b509af" transform="rotate(45 2104 -176.5)" />
      </g>
    </svg>
  );
}

/** Same wordmark, but each letter rises in one after another and the magenta diamond pops last. Used by the splash screen. */
export function AnimatedLogo({ className = "h-16 w-auto text-black" }: { className?: string }) {
  const order = [...PATHS].map((p, i) => ({ p, i })).reverse(); // Arabic reads right-to-left: start from the last path in the file's x order
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 269 2492 1072.02" role="img" aria-label="جوريتا" fill="currentColor" className={className}>
      <g transform="translate(0 1025) scale(1 -1)">
        {order.map(({ p: [t, d], i }, n) => (
          <g key={i} transform={t}>
            <motion.path d={d} initial={{ opacity: 0, y: -170 }} animate={{ opacity: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 140, damping: 16, delay: 0.15 + n * 0.09 }} />
          </g>
        ))}
        <motion.g style={{ transformBox: "fill-box", transformOrigin: "center" }}
          initial={{ scale: 0, rotate: -90, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.15 + order.length * 0.09 + 0.1 }}>
          {/* rect in local coords: rotated square */}
          <rect x="2005.35" y="-275.15" width="197.3" height="197.3" fill="#b509af" transform="rotate(45 2104 -176.5)" />
        </motion.g>
      </g>
    </svg>
  );
}
