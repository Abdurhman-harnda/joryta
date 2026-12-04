"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useToast } from "@/lib/toast";

function beep() {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    [880, 1175, 1568].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = f; o.type = "sine"; o.connect(g); g.connect(ctx.destination);
      const t = ctx.currentTime + i * 0.16;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
      o.start(t); o.stop(t + 0.16);
    });
  } catch { /* sound blocked until the first click */ }
}

/** Polls every 20s. New order → sound + toast + browser notification + tab title flash. */
export default function AdminBell() {
  const toast = useToast();
  const last = useRef<number | null>(null);
  const [muted, setMuted] = useState(false);
  const alerts = useQuery({ queryKey: ["admin", "alerts"], queryFn: api.adminAlerts, refetchInterval: 20_000, refetchIntervalInBackground: true, staleTime: 0 });

  useEffect(() => { try { setMuted(localStorage.getItem("joryta_mute") === "1"); } catch { /* ignore */ } }, []);

  useEffect(() => {
    const n = alerts.data?.latestOrderNumber;
    if (n == null) return;
    if (last.current !== null && n > last.current) {
      if (!muted) beep();
      toast(`طلب جديد #${n} 🛒`);
      const old = document.title;
      document.title = `🔔 طلب جديد #${n}`;
      setTimeout(() => (document.title = old), 8000);
      try { if (Notification.permission === "granted") new Notification("جوريتا — طلب جديد", { body: `طلب رقم ${n}` }); } catch { /* ignore */ }
    }
    last.current = n;
  }, [alerts.data?.latestOrderNumber, muted, toast]);

  const pending = (alerts.data?.pendingOrders ?? 0) + (alerts.data?.pendingRequests ?? 0);
  return (
    <div className="flex items-center gap-2">
      <Link href="/admin/orders" className="relative flex h-10 items-center gap-2 rounded-full border border-neutral-200 bg-white px-4 text-sm font-semibold hover:border-black">
        🔔 <span className="hidden sm:inline">بانتظار المراجعة</span>
        {pending > 0 && <span className="rounded-full bg-brand-600 px-2 py-0.5 text-xs font-bold text-white">{pending}</span>}
      </Link>
      <button className="h-10 rounded-full border border-neutral-200 bg-white px-3 text-sm hover:border-black" title="الصوت"
        onClick={() => {
          const m = !muted; setMuted(m);
          try { localStorage.setItem("joryta_mute", m ? "1" : "0"); } catch { /* ignore */ }
          if (!m) { beep(); try { Notification.requestPermission(); } catch { /* ignore */ } }
        }}>{muted ? "🔕" : "🔊"}</button>
    </div>
  );
}
