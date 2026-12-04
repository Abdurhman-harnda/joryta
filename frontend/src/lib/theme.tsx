"use client";
import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from "react";

export type Theme = "light" | "dark" | "system";
const KEY = "joryta_theme";

/** Runs in <head> before first paint so there is no white flash in dark mode. */
export const THEME_SCRIPT = `try{var m=localStorage.getItem("${KEY}");var d=m==="dark"||((m==null||m==="system")&&matchMedia("(prefers-color-scheme: dark)").matches);var h=document.documentElement;h.classList.toggle("dark",d);h.style.colorScheme=d?"dark":"light"}catch(e){}`;

interface T { theme: Theme; resolved: "light" | "dark"; setTheme: (t: Theme) => void }
const Ctx = createContext<T>({ theme: "system", resolved: "light", setTheme: () => {} });
export const useTheme = () => useContext(Ctx);

function apply(theme: Theme): "light" | "dark" {
  const dark = theme === "dark" || (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  const h = document.documentElement;
  h.classList.toggle("dark", dark);
  h.style.colorScheme = dark ? "dark" : "light";
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", dark ? "#0f0b12" : "#b509af"));
  return dark ? "dark" : "light";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setT] = useState<Theme>("system");
  const [resolved, setR] = useState<"light" | "dark">("light");

  useEffect(() => {
    let saved: Theme = "system";
    try { const v = localStorage.getItem(KEY); if (v === "light" || v === "dark") saved = v; } catch {}
    setT(saved); setR(apply(saved));
  }, []);

  // follow the OS while on "system"
  useEffect(() => {
    if (theme !== "system") return;
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const f = () => setR(apply("system"));
    mq.addEventListener("change", f);
    return () => mq.removeEventListener("change", f);
  }, [theme]);

  const setTheme = useCallback((t: Theme) => {
    try { localStorage.setItem(KEY, t); } catch {}
    setT(t); setR(apply(t));
  }, []);

  return <Ctx.Provider value={{ theme, resolved, setTheme }}>{children}</Ctx.Provider>;
}
