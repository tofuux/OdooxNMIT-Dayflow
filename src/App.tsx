import { Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/layout/AppShell";
import { HomePage } from "./pages/HomePage";
import { LoginPage } from "./pages/LoginPage";
import {
  EmployeeAttendance,
  EmployeeDashboard,
  EmployeeLeave,
  EmployeePayroll,
  EmployeeProfile,
  EmployeeSettings,
} from "./pages/employee/EmployeePages";
import {
  AdminAttendance,
  AdminDashboard,
  AdminEmployees,
  AdminLeave,
  AdminPayroll,
  AdminReports,
  AdminSettings,
} from "./pages/admin/AdminPages";
import { useDemoAuth, type DemoRole } from "./context/DemoAuthContext";

function ProtectedRoute({ role, children }: { role: Exclude<DemoRole, null>; children: React.ReactNode }) {
  const auth = useDemoAuth();
  if (auth.loading) return <main className="app-loading">Loading Dayflow…</main>;
  if (!auth.user) return <Navigate to="/login" replace />;
  if (auth.role !== role) {
    return <Navigate to={auth.role === "hr" ? "/admin/dashboard" : "/employee/dashboard"} replace />;
  }
  return <AppShell role={role}>{children}</AppShell>;
}

function LoginRoute() {
  const auth = useDemoAuth();
  if (auth.loading) return <main className="app-loading">Loading Dayflow…</main>;
  if (auth.user) return <Navigate to={auth.role === "hr" ? "/admin/dashboard" : "/employee/dashboard"} replace />;
  return <LoginPage />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginRoute />} />
      <Route path="/employee/dashboard" element={<ProtectedRoute role="employee"><EmployeeDashboard /></ProtectedRoute>} />
      <Route path="/employee/profile" element={<ProtectedRoute role="employee"><EmployeeProfile /></ProtectedRoute>} />
      <Route path="/employee/attendance" element={<ProtectedRoute role="employee"><EmployeeAttendance /></ProtectedRoute>} />
      <Route path="/employee/leave" element={<ProtectedRoute role="employee"><EmployeeLeave /></ProtectedRoute>} />
      <Route path="/employee/payroll" element={<ProtectedRoute role="employee"><EmployeePayroll /></ProtectedRoute>} />
      <Route path="/employee/settings" element={<ProtectedRoute role="employee"><EmployeeSettings /></ProtectedRoute>} />
      <Route path="/admin/dashboard" element={<ProtectedRoute role="hr"><AdminDashboard /></ProtectedRoute>} />
      <Route path="/admin/employees" element={<ProtectedRoute role="hr"><AdminEmployees /></ProtectedRoute>} />
      <Route path="/admin/attendance" element={<ProtectedRoute role="hr"><AdminAttendance /></ProtectedRoute>} />
      <Route path="/admin/leave" element={<ProtectedRoute role="hr"><AdminLeave /></ProtectedRoute>} />
      <Route path="/admin/payroll" element={<ProtectedRoute role="hr"><AdminPayroll /></ProtectedRoute>} />
      <Route path="/admin/reports" element={<ProtectedRoute role="hr"><AdminReports /></ProtectedRoute>} />
      <Route path="/admin/settings" element={<ProtectedRoute role="hr"><AdminSettings /></ProtectedRoute>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}