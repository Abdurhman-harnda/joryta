"use client";
import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { FREE_SHIPPING_THRESHOLD, SHIPPING_FEE } from "./types";

export interface StdLine {
  kind: "std"; key: string; productId: string; title: string; titleEn?: string | null; unitPrice: number;
  quantity: number; minQty: number; imageUrl?: string | null; note?: string | null;
  optionIds?: number[]; optionLabels?: string[];
}
export interface CustomLine {
  kind: "custom"; key: string; serviceId: number; title: string; uploadedFileUrl: string; fileName: string;
  selectedOptionIds: number[]; optionLabels: string[]; quantity: number; unitPrice: number; notes?: string | null;
}
export type CartLine = StdLine | CustomLine;

interface CartCtx {
  lines: CartLine[];
  ready: boolean;
  add: (l: CartLine) => void;
  remove: (key: string) => void;
  setQty: (key: string, q: number) => void;
  setNote: (key: string, note: string) => void;
  clear: () => void;
  count: number;
  subtotal: number; // estimate only — the server recomputes every price
  shipping: number;
  total: number;
}
const Ctx = createContext<CartCtx>(null!);
export const useCart = () => useContext(Ctx);
const KEY = "joryta_cart";

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try { setLines(JSON.parse(localStorage.getItem(KEY) ?? "[]")); } catch { /* ignore */ }
    setReady(true);
  }, []);
  useEffect(() => { if (ready) localStorage.setItem(KEY, JSON.stringify(lines)); }, [lines, ready]);

  const add = (l: CartLine) =>
    setLines((p) => {
      const ex = p.find((x) => x.key === l.key);
      return ex ? p.map((x) => (x.key === l.key ? ({ ...x, quantity: x.quantity + l.quantity, ...(l.kind === "std" && l.note ? { note: l.note } : {}) } as CartLine) : x)) : [...p, l];
    });
  const remove = (key: string) => setLines((p) => p.filter((x) => x.key !== key));
  const setNote = (key: string, note: string) =>
    setLines((p) => p.map((x) => (x.key === key && x.kind === "std" ? { ...x, note } : x)));
  const setQty = (key: string, q: number) =>
    setLines((p) => p.map((x) => (x.key === key ? { ...x, quantity: Math.max(q, x.kind === "std" ? x.minQty : 1) } : x)));
  const clear = () => setLines([]);

  const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0);
  const shipping = lines.length === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;

  return (
    <Ctx.Provider value={{ lines, ready, add, remove, setQty, setNote, clear, count: lines.length, subtotal, shipping, total: subtotal + shipping }}>
      {children}
    </Ctx.Provider>
  );
}
