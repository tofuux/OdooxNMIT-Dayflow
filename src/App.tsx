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

function EmployeeRoute({ children }: { children: React.ReactNode }) {
  return <AppShell role="employee">{children}</AppShell>;
}

function AdminRoute({ children }: { children: React.ReactNode }) {
  return <AppShell role="hr">{children}</AppShell>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/employee/dashboard" element={<EmployeeRoute><EmployeeDashboard /></EmployeeRoute>} />
      <Route path="/employee/profile" element={<EmployeeRoute><EmployeeProfile /></EmployeeRoute>} />
      <Route path="/employee/attendance" element={<EmployeeRoute><EmployeeAttendance /></EmployeeRoute>} />
      <Route path="/employee/leave" element={<EmployeeRoute><EmployeeLeave /></EmployeeRoute>} />
      <Route path="/employee/payroll" element={<EmployeeRoute><EmployeePayroll /></EmployeeRoute>} />
      <Route path="/employee/settings" element={<EmployeeRoute><EmployeeSettings /></EmployeeRoute>} />
      <Route path="/admin/dashboard" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
      <Route path="/admin/employees" element={<AdminRoute><AdminEmployees /></AdminRoute>} />
      <Route path="/admin/attendance" element={<AdminRoute><AdminAttendance /></AdminRoute>} />
      <Route path="/admin/leave" element={<AdminRoute><AdminLeave /></AdminRoute>} />
      <Route path="/admin/payroll" element={<AdminRoute><AdminPayroll /></AdminRoute>} />
      <Route path="/admin/reports" element={<AdminRoute><AdminReports /></AdminRoute>} />
      <Route path="/admin/settings" element={<AdminRoute><AdminSettings /></AdminRoute>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}