"use client";
import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from "react";
import { api, tokenStore } from "./api";
import type { LoginRequest, RegisterRequest, User } from "./types";

interface AuthCtx {
  user: User | null;
  loading: boolean;
  login: (b: LoginRequest) => Promise<void>;
  otpLogin: (identifier: string, code: string) => Promise<void>;
  register: (b: RegisterRequest) => Promise<void>;
  logout: () => void;
}
const Ctx = createContext<AuthCtx>(null!);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!tokenStore.get()) { setLoading(false); return; }
    api.me().then(setUser).catch(() => tokenStore.clear()).finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (b: LoginRequest) => {
    const r = await api.login(b);
    tokenStore.set(r.token);
    setUser(r.user);
  }, []);
  const otpLogin = useCallback(async (identifier: string, code: string) => {
    const r = await api.otpVerify(identifier, code);
    tokenStore.set(r.token);
    setUser(r.user);
  }, []);
  const register = useCallback(async (b: RegisterRequest) => {
    const r = await api.register(b);
    tokenStore.set(r.token);
    setUser(r.user);
  }, []);
  const logout = useCallback(() => { tokenStore.clear(); setUser(null); }, []);

  return <Ctx.Provider value={{ user, loading, login, otpLogin, register, logout }}>{children}</Ctx.Provider>;
}
