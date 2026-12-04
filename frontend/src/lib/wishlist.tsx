"use client";
import { createContext, ReactNode, useContext, useEffect, useState } from "react";

interface W { ids: string[]; ready: boolean; has: (id: string) => boolean; toggle: (id: string) => void }
const Ctx = createContext<W>(null!);
export const useWishlist = () => useContext(Ctx);
const KEY = "joryta_wishlist";

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try { setIds(JSON.parse(localStorage.getItem(KEY) ?? "[]")); } catch { /* ignore */ }
    setReady(true);
  }, []);
  useEffect(() => { if (ready) localStorage.setItem(KEY, JSON.stringify(ids)); }, [ids, ready]);
  const toggle = (id: string) => setIds((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  return <Ctx.Provider value={{ ids, ready, has: (id) => ids.includes(id), toggle }}>{children}</Ctx.Provider>;
}
