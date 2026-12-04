"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

const MIN_MS = 700;   // always visible long enough to be seen

/** Top progress bar for page changes. Starts on internal link clicks / router.push, finishes when the path changes. */
export default function RouteProgress() {
  const path = usePathname();
  const [w, setW] = useState(0);
  const [on, setOn] = useState(false);
  const startedAt = useRef(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const hideT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cur = useRef(path);

  const start = () => {
    if (hideT.current) clearTimeout(hideT.current);
    if (timer.current) clearInterval(timer.current);
    startedAt.current = Date.now();
    setOn(true); setW(8);
    timer.current = setInterval(() => setW((x) => (x < 85 ? x + (90 - x) * 0.08 : x)), 120);
  };
  const done = () => {
    if (!startedAt.current) return;
    const wait = Math.max(0, MIN_MS - (Date.now() - startedAt.current));
    hideT.current = setTimeout(() => {
      if (timer.current) clearInterval(timer.current);
      setW(100);
      hideT.current = setTimeout(() => { setOn(false); setW(0); startedAt.current = 0; }, 350);
    }, wait);
  };

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement).closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin || u.pathname === location.pathname) return;
      start();
    };
    const orig = history.pushState;
    // start() is deferred: Next calls pushState during its own render phase, where setState is not allowed
    history.pushState = function (...args: Parameters<History["pushState"]>) {
      const url = args[2];
      try { if (url && new URL(String(url), location.href).pathname !== location.pathname) setTimeout(start, 0); } catch { /* ignore */ }
      return orig.apply(this, args);
    };
    document.addEventListener("click", onClick);
    return () => { document.removeEventListener("click", onClick); history.pushState = orig; };
  }, []);

  useEffect(() => { if (cur.current !== path) { cur.current = path; done(); } }, [path]);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[95] h-1" style={{ opacity: on ? 1 : 0, transition: "opacity .3s" }}>
      <div className="h-full bg-brand-600 shadow-[0_0_12px_#b509af]" style={{ width: `${w}%`, marginInlineStart: 0, transition: "width .25s ease-out", float: "right" }} />
    </div>
  );
}
