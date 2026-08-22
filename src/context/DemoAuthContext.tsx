import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

export type DemoRole = "employee" | "hr" | null;

type DemoAuthValue = {
  role: DemoRole;
  selectRole: (role: Exclude<DemoRole, null>) => void;
  logout: () => void;
};

const DemoAuthContext = createContext<DemoAuthValue | undefined>(undefined);
const STORAGE_KEY = "dayflow-demo-role";

export function DemoAuthProvider({ children }: { children: ReactNode }) {
  // Temporary demo authentication. Replace with real auth later.
  const [role, setRole] = useState<DemoRole>(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === "employee" || stored === "hr" ? stored : null;
  });

  const value = useMemo<DemoAuthValue>(
    () => ({
      role,
      selectRole: (nextRole) => {
        localStorage.setItem(STORAGE_KEY, nextRole);
        setRole(nextRole);
      },
      logout: () => {
        localStorage.removeItem(STORAGE_KEY);
        setRole(null);
      },
    }),
    [role],
  );

  return <DemoAuthContext.Provider value={value}>{children}</DemoAuthContext.Provider>;
}

export function useDemoAuth() {
  const context = useContext(DemoAuthContext);
  if (!context) throw new Error("useDemoAuth must be used within DemoAuthProvider");
  return context;
}
