"use client";
import { useI18n } from "@/lib/i18n";
import { ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { assetUrl } from "@/lib/api";
import SafeImg from "./SafeImg";

type Img = { id: number | string; imageUrl: string };
const MAX = 5;
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

/* ---------- product gallery: hover lens zoom, swipe, thumbnails, opens the lightbox ---------- */
export default function ImageGallery({ images, alt, overlay }: { images: Img[]; alt: string; overlay?: ReactNode }) {
  const { t, dir } = useI18n();
  const rtl = dir === "rtl";
  const [i, setI] = useState(0);
  const [lens, setLens] = useState<{ x: number; y: number } | null>(null);
  const [open, setOpen] = useState(false);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const n = images.length;
  const go = useCallback((d: number) => setI((v) => (n ? (v + d + n) % n : 0)), [n]);
  const src = (k: number) => (images[k] ? assetUrl(images[k].imageUrl) : null);

  return (
    <div>
      <div
        className="group relative aspect-square cursor-zoom-in select-none overflow-hidden rounded-3xl border border-neutral-200 bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
        role="button" tabIndex={0} aria-label={t("فتح الصورة بملء الشاشة")}
        onClick={() => n > 0 && setOpen(true)}
        onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && n > 0) { e.preventDefault(); setOpen(true); } else if (e.key === "ArrowLeft") go(rtl ? 1 : -1); else if (e.key === "ArrowRight") go(rtl ? -1 : 1); }}
        onMouseMove={(e) => {
          if (!window.matchMedia("(hover: hover)").matches) return;
          const r = e.currentTarget.getBoundingClientRect();
          setLens({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
        }}
        onMouseLeave={() => setLens(null)}
        onTouchStart={(e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
        onTouchEnd={(e) => {
          const s = touch.current; touch.current = null;
          if (!s || n < 2) return;
          const dx = e.changedTouches[0].clientX - s.x, dy = e.changedTouches[0].clientY - s.y;
          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);   // RTL: swipe left = next
        }}
      >
        <SafeImg src={src(i)} alt={alt} className="h-full w-full object-cover transition-transform duration-200 ease-out"
          />
        {lens && src(i) && (
          <div aria-hidden className="pointer-events-none absolute inset-0 hidden bg-no-repeat md:block"
            style={{ backgroundImage: `url(${src(i)})`, backgroundSize: "260%", backgroundPosition: `${lens.x}% ${lens.y}%` }} />
        )}
        {overlay}
        {n > 1 && (
          <>
            <button dir="ltr" aria-label={rtl ? t("الصورة التالية") : t("الصورة السابقة")} onClick={(e) => { e.stopPropagation(); go(rtl ? 1 : -1); }}
              className="absolute left-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-lg text-black shadow transition hover:bg-black hover:text-white group-hover:flex">‹</button>
            <button dir="ltr" aria-label={rtl ? t("الصورة السابقة") : t("الصورة التالية")} onClick={(e) => { e.stopPropagation(); go(rtl ? -1 : 1); }}
              className="absolute right-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-lg text-black shadow transition hover:bg-black hover:text-white group-hover:flex">›</button>
          </>
        )}
        {n > 0 && (
          <span className="pointer-events-none absolute bottom-3 start-3 flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1.5 text-[11px] font-medium text-white backdrop-blur">
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3M11 8v6M8 11h6" /></svg>
            {t("تكبير")}{n > 1 && ` • ${i + 1}/${n}`}
          </span>
        )}
        {n > 1 && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5 md:hidden">
            {images.map((_, k) => <span key={k} className={`h-1.5 rounded-full transition-all ${k === i ? "w-4 bg-white" : "w-1.5 bg-white/60"}`} />)}
          </div>
        )}
      </div>

      {n > 1 && (
        <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
          {images.map((im, k) => (
            <button key={im.id} onClick={() => setI(k)} aria-label={t("الصورة {0}", [k + 1])}
              className={`h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition ${k === i ? "border-brand-600" : "border-transparent opacity-70 hover:opacity-100"}`}>
              <SafeImg src={src(k)} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      <AnimatePresence>
        {open && <Lightbox images={images} index={i} alt={alt} onIndex={setI} onClose={() => setOpen(false)} />}
      </AnimatePresence>
    </div>
  );
}

/* ---------- fullscreen viewer: zoom (wheel / pinch / buttons / double-tap), pan, swipe, keyboard, fullscreen ---------- */
function Lightbox({ images, index, alt, onIndex, onClose }: { images: Img[]; index: number; alt: string; onIndex: (n: number) => void; onClose: () => void }) {
  const { t: tr, dir } = useI18n();
  const rtl = dir === "rtl";
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [t, setT] = useState({ s: 1, x: 0, y: 0 });
  const [drag, setDrag] = useState(false);
  const [fs, setFs] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [rot, setRot] = useState(0);                       // quarter turns
  const [bg, setBg] = useState<"dark" | "light" | "check">("dark");
  const [play, setPlay] = useState(false);                 // slideshow
  const [nat, setNat] = useState<{ w: number; h: number } | null>(null);
  const [help, setHelp] = useState(false);
  const ptrs = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<number | null>(null);
  const start = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const lastTap = useRef(0);
  const n = images.length;
  const url = assetUrl(images[index]?.imageUrl);

  useEffect(() => setMounted(true), []);
  useEffect(() => { setT({ s: 1, x: 0, y: 0 }); setRot(0); setNat(null); }, [index]);
  useEffect(() => {   // lock page scroll while open
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => { document.documentElement.style.overflow = prev; };
  }, []);
  useEffect(() => {   // preload neighbours so next/prev is instant
    [index - 1, index + 1].forEach((k) => { if (images[k]) { const im = new Image(); im.src = assetUrl(images[k].imageUrl); } });
  }, [index, images]);
  useEffect(() => {
    const f = () => setFs(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", f);
    return () => document.removeEventListener("fullscreenchange", f);
  }, []);

  const go = useCallback((d: number) => onIndex((index + d + n) % n), [index, n, onIndex]);
  useEffect(() => {   // slideshow: every 3.5s, paused while zoomed
    if (!play || n < 2 || t.s > 1) return;
    const id = setTimeout(() => go(1), 3500);
    return () => clearTimeout(id);
  }, [play, index, n, t.s, go]);

  const bounds = (s: number) => {
    const r = stage.current?.getBoundingClientRect();
    return r ? { bx: ((s - 1) * r.width) / 2, by: ((s - 1) * r.height) / 2 } : { bx: 0, by: 0 };
  };
  const fit = useCallback((v: { s: number; x: number; y: number }) => {
    const { bx, by } = bounds(v.s);
    return { s: v.s, x: clamp(v.x, -bx, bx), y: clamp(v.y, -by, by) };
  }, []);
  /** zoom by `factor` keeping the point under (cx,cy) fixed */
  const zoomAt = useCallback((factor: number, cx?: number, cy?: number) => {
    const r = stage.current?.getBoundingClientRect();
    setT((v) => {
      const s = clamp(v.s * factor, 1, MAX);
      if (s === 1) return { s: 1, x: 0, y: 0 };
      const px = r && cx != null ? cx - (r.left + r.width / 2) : 0;
      const py = r && cy != null ? cy - (r.top + r.height / 2) : 0;
      const k = s / v.s;
      return fit({ s, x: px - (px - v.x) * k, y: py - (py - v.y) * k });
    });
  }, [fit]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft") go(rtl ? 1 : -1);
      else if (e.key === "ArrowRight") go(rtl ? -1 : 1);
      else if (e.key === "+" || e.key === "=") zoomAt(1.4);
      else if (e.key === "-") zoomAt(1 / 1.4);
      else if (e.key === "0") setT({ s: 1, x: 0, y: 0 });
      else if (e.key.toLowerCase() === "r") setRot((r) => (r + 1) % 4);
      else if (e.key === " ") { e.preventDefault(); setPlay((v) => !v); }
      else if (e.key.toLowerCase() === "f") toggleFsRef.current();
      else if (e.key === "?") setHelp((v) => !v);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [go, onClose, zoomAt]);

  const toggleFsRef = useRef<() => void>(() => {});
  const toggleFs = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else root.current?.requestFullscreen?.().catch(() => {});
  };
  toggleFsRef.current = toggleFs;

  const down = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.current.size === 1) { start.current = { x: e.clientX, y: e.clientY, moved: false }; setDrag(true); }
    else { pinch.current = null; start.current = null; }
  };
  const move = (e: React.PointerEvent) => {
    const p = ptrs.current.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (start.current && Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 8) start.current.moved = true;
    if (ptrs.current.size === 2) {
      const [a, b] = [...ptrs.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch.current) zoomAt(d / pinch.current, (a.x + b.x) / 2, (a.y + b.y) / 2);
      pinch.current = d;
    } else if (ptrs.current.size === 1 && t.s > 1) {
      setT((v) => fit({ ...v, x: v.x + dx, y: v.y + dy }));
    }
  };
  const up = (e: React.PointerEvent) => {
    const s = start.current;
    ptrs.current.delete(e.pointerId);
    if (ptrs.current.size < 2) pinch.current = null;
    if (ptrs.current.size === 0) {
      setDrag(false); start.current = null;
      if (s) {
        const dx = e.clientX - s.x;
        if (!s.moved) {   // tap → double-tap toggles zoom
          const now = Date.now();
          if (now - lastTap.current < 300) { t.s > 1 ? setT({ s: 1, x: 0, y: 0 }) : zoomAt(2.6, e.clientX, e.clientY); lastTap.current = 0; }
          else lastTap.current = now;
        } else if (t.s === 1 && Math.abs(dx) > 70 && n > 1) go(dx < 0 ? 1 : -1);   // swipe between images
      }
    }
  };

  const download = async () => {
    try {
      const blob = await (await fetch(url)).blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${alt.replace(/[^\p{L}\p{N}]+/gu, "-")}-${index + 1}.${(blob.type.split("/")[1] || "jpg").replace("jpeg", "jpg")}`;
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch { window.open(url, "_blank"); }
  };
  // when rotated a quarter turn the picture must shrink so it still fits the stage
  const rect = stage.current?.getBoundingClientRect();
  let rotFit = 1;
  if (rot % 2 === 1 && rect && nat) {
    const k = Math.min(rect.width / nat.w, rect.height / nat.h);          // displayed size of the un-rotated picture
    const dw = nat.w * k, dh = nat.h * k;
    rotFit = Math.min(rect.width / dh, rect.height / dw, 1);
  }
  const mini = t.s > 1 && rect ? {
    w: 100 / t.s, h: 100 / t.s,
    l: 50 - 50 / t.s - (t.x / (t.s * rect.width)) * 100,
    tp: 50 - 50 / t.s - (t.y / (t.s * rect.height)) * 100,
  } : null;
  const bgClass = bg === "light" ? "bg-white" : bg === "check" ? "bg-[length:20px_20px] [background-image:conic-gradient(#d4d4d4_25%,#fff_0_50%,#d4d4d4_0_75%,#fff_0)]" : "";

  if (!mounted) return null;
  const btn = "flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-white/25 disabled:opacity-30";
  return createPortal(
    <motion.div ref={root} role="dialog" aria-modal="true" aria-label={tr("معاينة {0}", [alt])}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
      className="theme-fixed fixed inset-0 z-[100] flex flex-col bg-neutral-950/95 text-white">
      {/* top bar */}
      <div className="flex items-center justify-between gap-3 p-3 sm:p-4">
        <div className="min-w-0 truncate text-sm text-white/80">{alt}{n > 1 && <span className="ms-2 text-white/50">{index + 1} / {n}</span>}</div>
        <div className="flex items-center gap-2">
          <button className={btn} onClick={() => zoomAt(1 / 1.5)} disabled={t.s <= 1} aria-label={tr("تصغير")}>−</button>
          <span className="w-12 text-center text-xs tabular-nums text-white/70">{Math.round(t.s * 100)}%</span>
          <button className={btn} onClick={() => zoomAt(1.5)} disabled={t.s >= MAX} aria-label={tr("تكبير")}>+</button>
          <button className={`${btn} hidden sm:flex`} onClick={() => setT({ s: 1, x: 0, y: 0 })} disabled={t.s === 1} aria-label={tr("إعادة الضبط")} title={tr("إعادة الضبط (0)")}>⟲</button>
          <button className={btn} onClick={() => setRot((r) => (r + 1) % 4)} aria-label={tr("تدوير")} title={tr("تدوير (R)")}>
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 12a8 8 0 11-2.6-5.9M20 4v5h-5" /></svg>
          </button>
          <button className={`${btn} hidden sm:flex`} onClick={() => setBg((b) => (b === "dark" ? "light" : b === "light" ? "check" : "dark"))} aria-label={tr("تغيير الخلفية")} title={tr("الخلفية: داكن / فاتح / شفاف")}>
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2"><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M12 4v16M4 12h16" opacity=".5" /></svg>
          </button>
          {n > 1 && (
            <button className={btn} onClick={() => setPlay((v) => !v)} aria-label={play ? tr("إيقاف العرض") : tr("عرض تلقائي")} title={tr("عرض تلقائي (مسافة)")}>
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">{play ? <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /> : <path d="M8 5.5v13l11-6.5z" />}</svg>
            </button>
          )}
          <button className={`${btn} hidden sm:flex`} onClick={download} aria-label={tr("تحميل الصورة")} title={tr("تحميل الصورة")}>
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 4v11M7 11l5 5 5-5M5 20h14" /></svg>
          </button>
          <a className={`${btn} hidden sm:flex`} href={url} target="_blank" rel="noreferrer" aria-label={tr("فتح الصورة الأصلية")} title={tr("فتح الصورة الأصلية")}>
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5" /></svg>
          </a>
          {typeof document !== "undefined" && document.fullscreenEnabled && (
            <button className={btn} onClick={toggleFs} aria-label={fs ? tr("إنهاء ملء الشاشة") : tr("ملء الشاشة")} title={tr("ملء الشاشة")}>
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                {fs ? <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /> : <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />}
              </svg>
            </button>
          )}
          <button className={btn} onClick={onClose} aria-label={tr("إغلاق")}>✕</button>
        </div>
      </div>

      {/* stage */}
      <div className="relative min-h-0 flex-1">
        <div ref={stage} className={`absolute inset-0 touch-none overflow-hidden ${bgClass} ${t.s > 1 ? (drag ? "cursor-grabbing" : "cursor-grab") : "cursor-zoom-in"}`}
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
          onWheel={(e) => zoomAt(e.deltaY < 0 ? 1.18 : 1 / 1.18, e.clientX, e.clientY)}
          onDoubleClick={(e) => { if ((e.nativeEvent as PointerEvent).pointerType === "touch") return; t.s > 1 ? setT({ s: 1, x: 0, y: 0 }) : zoomAt(2.6, e.clientX, e.clientY); }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt={alt} draggable={false} onLoad={(e) => setNat({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
            className="h-full w-full select-none object-contain"
            style={{ transform: `translate(${t.x}px, ${t.y}px) scale(${t.s * rotFit}) rotate(${rot * 90}deg)`, transition: drag ? "none" : "transform 0.22s ease-out" }} />
        </div>
        {mini && (
          <div aria-hidden className="pointer-events-none absolute bottom-3 end-3 h-20 w-20 overflow-hidden rounded-lg border border-white/30 bg-black/50 shadow-lg backdrop-blur">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt="" className="h-full w-full object-contain opacity-70" style={{ transform: `rotate(${rot * 90}deg)` }} />
            <span className="absolute rounded-sm border-2 border-brand-500 bg-brand-500/20" style={{ width: `${mini.w}%`, height: `${mini.h}%`, left: `${mini.l}%`, top: `${mini.tp}%` }} />
          </div>
        )}
        {n > 1 && (
          <>
            <button dir="ltr" className={`${btn} absolute left-3 top-1/2 -translate-y-1/2`} onClick={() => go(rtl ? 1 : -1)} aria-label={rtl ? tr("التالية") : tr("السابقة")}>‹</button>
            <button dir="ltr" className={`${btn} absolute right-3 top-1/2 -translate-y-1/2`} onClick={() => go(rtl ? -1 : 1)} aria-label={rtl ? tr("السابقة") : tr("التالية")}>›</button>
          </>
        )}
      </div>

      {/* thumbnails + hint */}
      <div className="p-3 sm:p-4">
        {n > 1 && (
          <div className="mb-2 flex justify-center gap-2 overflow-x-auto">
            {images.map((im, k) => (
              <button key={im.id} onClick={() => onIndex(k)} aria-label={tr("الصورة {0}", [k + 1])}
                className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 transition ${k === index ? "border-brand-500" : "border-transparent opacity-50 hover:opacity-100"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={assetUrl(im.imageUrl)} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}
        <div className="mx-auto mb-1 hidden max-w-xs items-center gap-3 sm:flex" dir="ltr">
          <span className="text-xs text-white/50">−</span>
          <input type="range" min={1} max={MAX} step={0.05} value={t.s} aria-label={tr("مستوى التكبير")}
            onChange={(e) => { const v = Number(e.target.value); setT((c) => (v === 1 ? { s: 1, x: 0, y: 0 } : fit({ ...c, s: v }))); }}
            className="h-1 flex-1 cursor-pointer accent-[#b509af]" />
          <span className="text-xs text-white/50">+</span>
        </div>
        {help ? (
          <p className="text-center text-[11px] leading-6 text-white/60">{tr("+ / − تكبير • 0 إعادة • R تدوير • مسافة عرض تلقائي • F ملء الشاشة • ← → تنقّل • Esc إغلاق")} • <button className="underline" onClick={() => setHelp(false)}>{tr("إخفاء")}</button></p>
        ) : (
          <p className="text-center text-[11px] text-white/40">{tr("عجلة الفأرة أو اللمس بإصبعين للتكبير • اسحب للتحريك • نقرتان للتكبير السريع")} • <button className="underline" onClick={() => setHelp(true)}>{tr("اختصارات (?)")}</button></p>
        )}
      </div>
    </motion.div>,
    document.body,
  );
}
