import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Banknote,
  CalendarCheck,
  CalendarDays,
  ChevronDown,
  Clock3,
  FileBarChart,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  UserRound,
  UsersRound,
  X,
} from "lucide-react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { DayflowLogo } from "../brand/DayflowLogo";
import { adminIdentity, employeeIdentity } from "../../data/mockData";
import { useDemoAuth, type DemoRole } from "../../context/DemoAuthContext";

const employeeNav = [
  { label: "Dashboard", path: "/employee/dashboard", icon: LayoutDashboard },
  { label: "My Profile", path: "/employee/profile", icon: UserRound },
  { label: "Attendance", path: "/employee/attendance", icon: Clock3 },
  { label: "Leave & Time Off", path: "/employee/leave", icon: CalendarDays },
  { label: "Payroll", path: "/employee/payroll", icon: Banknote },
  { label: "Settings", path: "/employee/settings", icon: Settings },
];

const adminNav = [
  { label: "Dashboard", path: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Employees", path: "/admin/employees", icon: UsersRound },
  { label: "Attendance", path: "/admin/attendance", icon: CalendarCheck },
  { label: "Leave Requests", path: "/admin/leave", icon: CalendarDays },
  { label: "Payroll", path: "/admin/payroll", icon: Banknote },
  { label: "Reports", path: "/admin/reports", icon: FileBarChart },
  { label: "Settings", path: "/admin/settings", icon: Settings },
];

function Sidebar({
  role,
  close,
}: {
  role: Exclude<DemoRole, null>;
  close?: () => void;
}) {
  const navigate = useNavigate();
  const { logout } = useDemoAuth();
  const nav = role === "employee" ? employeeNav : adminNav;
  const identity = role === "employee" ? employeeIdentity : adminIdentity;

  const signOut = () => {
    logout();
    close?.();
    navigate("/login");
  };

  return (
    <div className="sidebar-inner">
      <div className="sidebar-logo"><DayflowLogo /></div>
      <nav className="sidebar-nav" aria-label={`${role === "employee" ? "Employee" : "Admin"} navigation`}>
        <span className="sidebar-label">Workspace</span>
        {nav.map(({ label, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end
            onClick={close}
            className={({ isActive }) => `sidebar-link${isActive ? " active" : ""}`}
          >
            <Icon size={19} strokeWidth={1.8} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-profile">
        <div className="avatar">{identity.initials}</div>
        <div className="sidebar-user">
          <strong>{identity.name}</strong>
          <span>{role === "employee" ? "Employee" : "HR / Admin"}</span>
        </div>
        <button className="logout-button" onClick={signOut} aria-label="Log out">
          <LogOut size={18} />
        </button>
      </div>
    </div>
  );
}

export function AppShell({
  role,
  children,
}: {
  role: Exclude<DemoRole, null>;
  children: ReactNode;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();
  const identity = role === "employee" ? employeeIdentity : adminIdentity;

  useEffect(() => setDrawerOpen(false), [location.pathname]);

  return (
    <div className="app-shell">
      <aside className="desktop-sidebar"><Sidebar role={role} /></aside>
      <div className="app-column">
        <header className="app-header">
          <button className="mobile-menu" onClick={() => setDrawerOpen(true)} aria-label="Open navigation">
            <Menu size={22} />
          </button>
          <div className="header-context">
            <span>{role === "employee" ? employeeIdentity.id : "People Operations"}</span>
          </div>
          <div className="header-actions">
            <button className="header-period">
              <CalendarDays size={17} />
              <span>August 2026</span>
              <ChevronDown size={15} />
            </button>
            <button className="header-avatar" aria-label={`${identity.name} account`}>{identity.initials}</button>
          </div>
        </header>
        <motion.main
          key={location.pathname}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="app-content"
        >
          {children}
        </motion.main>
      </div>

      <AnimatePresence>
        {drawerOpen && (
          <>
            <motion.button
              className="drawer-backdrop"
              aria-label="Close navigation"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
            />
            <motion.aside
              className="mobile-drawer"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            >
              <button className="drawer-close" onClick={() => setDrawerOpen(false)} aria-label="Close navigation">
                <X size={22} />
              </button>
              <Sidebar role={role} close={() => setDrawerOpen(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
