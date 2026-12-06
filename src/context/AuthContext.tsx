import React, { createContext, useContext, useEffect, useState } from "react";

import { api, clearToken, getToken, mergeGuestCart, setToken } from "../api/client";
import type { AuthResponse, User } from "../api/types";

interface AuthContextValue {
  token: string | null;
  user: User | null;
  loading: boolean;
  sendCode: (phone: string) => Promise<SendCodeResponse>;
  verifyCode: (phone: string, code: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

export interface SendCodeResponse {
  message: string;
  /** Only returned by the API outside production. */
  devCode?: string;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setTokenState] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const stored = await getToken();
      setTokenState(stored);
      if (stored) {
        try {
          const me = await api<User>("/auth/me");
          setUser(me);
        } catch {
          // token might be expired
        }
      }
      setLoading(false);
    })();
  }, []);

  const sendCode = async (phone: string) => {
    return api<SendCodeResponse>("/auth/send-code", {
      method: "POST",
      body: JSON.stringify({ phone }),
    });
  };

  const verifyCode = async (phone: string, code: string) => {
    const result = await api<AuthResponse>("/auth/verify-code", {
      method: "POST",
      body: JSON.stringify({ phone, code }),
    });
    await setToken(result.access_token);
    setTokenState(result.access_token);
    setUser(result.user ?? null);
    // Merge guest cart into server
    try {
      await mergeGuestCart();
    } catch {}
  };

  const logout = async () => {
    await clearToken();
    setTokenState(null);
    setUser(null);
  };

  const refreshUser = async () => {
    try {
      const me = await api<User>("/auth/me");
      setUser(me);
    } catch {}
  };

  return (
    <AuthContext.Provider
      value={{ token, user, loading, sendCode, verifyCode, logout, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}