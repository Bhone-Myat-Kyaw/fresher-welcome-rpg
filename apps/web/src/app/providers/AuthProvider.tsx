import { useEffect, useState } from "react";
import {
  adminLoginResponseSchema,
  adminLogoutResponseSchema,
  adminMeResponseSchema,
} from "@fresher/contracts";
import { apiFetch } from "@/shared/api/client";
import { queryClient } from "@/shared/api/queryClient";
import type { AdminUser } from "@/shared/types/domain";
import { AuthContext } from "./auth-context";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    apiFetch("/api/admin/auth/me", { schema: adminMeResponseSchema })
      .then((data) => {
        if (!cancelled) setUser(data.user);
      })
      .catch(() => {
        if (!cancelled) setUser(null);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function login(email: string, password: string) {
    const data = await apiFetch("/api/admin/auth/login", {
      method: "POST",
      body: { email, password },
      schema: adminLoginResponseSchema,
    });
    setUser(data.user);
  }

  async function logout() {
    try {
      await apiFetch("/api/admin/auth/logout", {
        method: "POST",
        schema: adminLogoutResponseSchema,
      });
    } finally {
      setUser(null);
      queryClient.clear();
    }
  }

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
