"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api } from "@/lib/api-client";
import type { UserDto } from "@/shared/types";

/**
 * AuthProvider (kao u skripti predmeta): React Context koji celoj aplikaciji
 * daje podatke o prijavljenom korisniku i akcije login, register, logout.
 *
 * Token je u httpOnly kolačiću, pa ga JavaScript ne vidi. Zato pri učitavanju
 * pitamo server ko je prijavljen (GET /api/auth/me).
 */

type RegisterInput = { firstName: string; lastName: string; email: string; password: string };

type AuthContextValue = {
  user: UserDto | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<UserDto>;
  register: (data: RegisterInput) => Promise<UserDto>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  setUser: (u: UserDto | null) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserDto | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const data = await api.get<{ user: UserDto | null }>("/api/auth/me");
      setUser(data.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  // pri prvom učitavanju aplikacije proveravamo da li postoji važeća sesija
  useEffect(() => {
    api
      .get<{ user: UserDto | null }>("/api/auth/me")
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const data = await api.post<{ user: UserDto }>("/api/auth/login", { email, password });
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (input: RegisterInput) => {
    const data = await api.post<{ user: UserDto }>("/api/auth/register", input);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    await api.post("/api/auth/logout");
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, refresh, setUser }),
    [user, loading, login, register, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** Hook za pristup kontekstu: const { user, login } = useAuth(); */
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth mora biti korišćen unutar <AuthProvider>");
  return ctx;
}
