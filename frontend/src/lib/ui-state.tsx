"use client";
import { createContext, ReactNode, useContext, useState } from "react";
import { useRouter } from "next/navigation";

// The cart is a normal page (/cart) now: lighter and smoother than a sliding drawer.
// setCartOpen(true) is kept so existing buttons keep working — it just navigates.
interface UI { cartOpen: boolean; setCartOpen: (b: boolean) => void; searchOpen: boolean; setSearchOpen: (b: boolean) => void }
const Ctx = createContext<UI>(null!);
export const useUI = () => useContext(Ctx);

export function UIProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [searchOpen, setSearchOpen] = useState(false);
  const setCartOpen = (b: boolean) => { if (b) router.push("/cart"); };
  return <Ctx.Provider value={{ cartOpen: false, setCartOpen, searchOpen, setSearchOpen }}>{children}</Ctx.Provider>;
}
