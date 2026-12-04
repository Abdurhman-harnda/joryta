"use client";
import { useState } from "react";

/** Shows an image only if the file exists in /public. If it is missing nothing is rendered (no broken icon). */
export default function OptionalImage({ src, className = "", onState }: { src: string; className?: string; onState?: (ok: boolean) => void }) {
  const [ok, setOk] = useState<boolean | null>(null);
  if (ok === false) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" loading="lazy" className={`${className} transition-opacity duration-500 ${ok ? "opacity-100" : "opacity-0"}`}
      onLoad={() => { setOk(true); onState?.(true); }} onError={() => { setOk(false); onState?.(false); }} />
  );
}
