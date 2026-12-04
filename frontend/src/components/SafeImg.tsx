"use client";
import { useEffect, useRef, useState } from "react";
import Icon from "./Icons";

export default function SafeImg({ src, alt, className = "" }: { src?: string | null; alt: string; className?: string }) {
  const [bad, setBad] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  // the image can finish loading before React hydrates (onLoad would never fire)
  useEffect(() => { if (ref.current?.complete && ref.current.naturalWidth > 0) setLoaded(true); }, [src]);
  if (!src || bad)
    return (
      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-50 via-white to-neutral-100 text-brand-200">
        <Icon name="package" className="h-1/3 w-1/3 max-h-16 max-w-16" />
      </div>
    );
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img ref={ref} src={src} alt={alt} loading="lazy" onLoad={() => setLoaded(true)} onError={() => setBad(true)}
      className={`${className} transition-opacity duration-500 ${loaded ? "opacity-100" : "opacity-0"}`} />
  );
}
