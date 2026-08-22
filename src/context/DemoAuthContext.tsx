import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { getSession, login as loginWithApi } from "../lib/dayflowApi";
import type { PublicAccountAuth, SessionDocument } from "../types/dayflow";

export type DemoRole = "employee" | "hr" | null;

export type DemoUser = PublicAccountAuth & {
  employeeId?: string;
};

type DemoAuthValue = {
  role: DemoRole;
  user: DemoUser | null;
  loading: boolean;
  login: (email: string, password: string, role: Exclude<DemoRole, null>) => Promise<boolean>;
  logout: () => void;
};

const DemoAuthContext = createContext<DemoAuthValue | undefined>(undefined);
const STORAGE_KEY = "dayflow-user-id";

function userFromDocument(document: SessionDocument): DemoUser {
  return "profile" in document
    ? { ...document.auth, employeeId: document.profile.employment.employeeId }
    : document.auth;
}

export function DemoAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<DemoUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const restoreSession = async () => {
      const userId = localStorage.getItem(STORAGE_KEY);
      try {
        const document = userId ? await getSession(userId) : null;
        if (active) setUser(document ? userFromDocument(document) : null);
      } catch {
        localStorage.removeItem(STORAGE_KEY);
        if (active) setUser(null);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };
    void restoreSession();
    return () => {
      active = false;
    };
  }, []);

  const value = useMemo<DemoAuthValue>(
    () => ({
      role: user?.role ?? null,
      user,
      loading,
      login: async (email, password, role) => {
        try {
          const result = await loginWithApi({ email: email.trim(), password, role });
          const authenticatedUser = userFromDocument(result.document);
          localStorage.setItem(STORAGE_KEY, authenticatedUser.userId);
          setUser(authenticatedUser);
          return true;
        } catch {
          return false;
        }
      },
      logout: () => {
        localStorage.removeItem(STORAGE_KEY);
        setUser(null);
      },
    }),
    [loading, user],
  );

  return <DemoAuthContext.Provider value={value}>{children}</DemoAuthContext.Provider>;
}

export function useDemoAuth() {
  const context = useContext(DemoAuthContext);
  if (!context) throw new Error("useDemoAuth must be used within DemoAuthProvider");
  return context;
}
