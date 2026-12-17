"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { Role, User } from "@/domain/types";
import {
  getToken as readToken,
  login as loginUser,
  logout as logoutUser,
  register as registerUser,
  restoreSession,
  sendSmsCode,
  verifySms as verifySmsCode,
} from "@/modules/auth/session";

type AuthContextValue = {
  user: User | null;
  token: string | null;
  ready: boolean;
  login: (identifier: string, password: string, locale?: string) => Promise<User | null>;
  verifySms: (phone: string, code: string, locale?: string) => ReturnType<typeof verifySmsCode>;
  sendSms: (phone: string, locale?: string) => ReturnType<typeof sendSmsCode>;
  register: (
    input: { name: string; email: string; phone: string; role: Role; code?: string },
    locale?: string,
  ) => ReturnType<typeof registerUser>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    restoreSession().then((session) => {
      if (cancelled) return;
      setUser(session.user);
      setToken(session.token);
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      ready,
      login: async (identifier, password, locale = "ru") => {
        const next = await loginUser(identifier, password, locale);
        setUser(next);
        setToken(next ? readToken() : null);
        return next;
      },
      verifySms: async (phone, code, locale = "ru") => {
        const result = await verifySmsCode(phone, code, locale);
        if (result.ok && result.user) {
          setUser(result.user);
          setToken(readToken());
        }
        return result;
      },
      sendSms: (phone, locale = "ru") => sendSmsCode(phone, locale),
      register: async (input, locale = "ru") => {
        const result = await registerUser(input, locale);
        if (result.user) {
          setUser(result.user);
          setToken(readToken());
        }
        return result;
      },
      logout: () => {
        logoutUser();
        setUser(null);
        setToken(null);
      },
    }),
    [user, token, ready],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
