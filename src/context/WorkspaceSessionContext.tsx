import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { employeeIdentity, employees, leaveRequests } from "../data/mockData";

export type EmployeeRecord = (typeof employees)[number];
export type LeaveRecord = (typeof leaveRequests)[number] & { duration: string };

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const leaveDurations = ["2 days", "1 day", "4 days", "1 day"];

type Toast = { message: string } | null;

type WorkspaceSession = {
  periodLabel: string;
  monthIndex: number;
  year: number;
  setPeriod: (monthIndex: number, year: number) => void;
  shiftPeriod: (delta: number) => void;
  toast: Toast;
  notify: (message: string) => void;
  checkedIn: boolean;
  checkedOut: boolean;
  checkInTime: string | null;
  checkOutTime: string | null;
  checkInAt: number | null;
  checkOutAt: number | null;
  checkIn: () => void;
  checkOut: () => void;
  employees: EmployeeRecord[];
  addEmployee: (employee: Omit<EmployeeRecord, "id" | "status"> & { status?: EmployeeRecord["status"] }) => void;
  leaveRequests: LeaveRecord[];
  reviewLeave: (employee: string, status: "Approved" | "Declined") => void;
  addLeaveRequest: (request: Omit<LeaveRecord, "employee" | "initials" | "status">) => void;
  profile: { email: string; phone: string; location: string };
  updateProfile: (profile: { email: string; phone: string; location: string }) => void;
  notifications: Record<string, boolean>;
  toggleNotification: (key: string) => void;
  organization: { name: string; url: string; timezone: string; workWeek: string; country: string };
  updateOrganization: (organization: WorkspaceSession["organization"]) => void;
};

const WorkspaceSessionContext = createContext<WorkspaceSession | undefined>(undefined);

export function WorkspaceSessionProvider({ children }: { children: ReactNode }) {
  const [monthIndex, setMonthIndex] = useState(7);
  const [year, setYear] = useState(2026);
  const [toast, setToast] = useState<Toast>(null);
  const [checkedIn, setCheckedIn] = useState(false);
  const [checkedOut, setCheckedOut] = useState(false);
  const [checkInAt, setCheckInAt] = useState<number | null>(null);
  const [checkOutAt, setCheckOutAt] = useState<number | null>(null);
  const [checkInTime, setCheckInTime] = useState<string | null>(null);
  const [checkOutTime, setCheckOutTime] = useState<string | null>(null);
  const [directory, setDirectory] = useState<EmployeeRecord[]>(employees);
  const [leaves, setLeaves] = useState<LeaveRecord[]>(
    leaveRequests.map((request, index) => ({ ...request, duration: leaveDurations[index] ?? "1 day" })),
  );
  const [profile, setProfile] = useState({
    email: employeeIdentity.email,
    phone: "+91 98765 43210",
    location: "Bengaluru, India",
  });
  const [notifications, setNotifications] = useState<Record<string, boolean>>({
    "Leave request updates": true,
    "Payroll notifications": true,
    "Attendance reminders": true,
    "Company announcements": false,
  });
  const [organization, setOrganization] = useState({
    name: "Dayflow Technologies Pvt. Ltd.",
    url: "dayflow.dayflow.app",
    timezone: "Asia/Kolkata (IST)",
    workWeek: "Monday–Friday",
    country: "India",
  });

  const notify = (message: string) => {
    setToast({ message });
    window.setTimeout(() => setToast(null), 2800);
  };

  const value = useMemo<WorkspaceSession>(
    () => ({
      periodLabel: `${MONTHS[monthIndex]} ${year}`,
      monthIndex,
      year,
      setPeriod: (nextMonth, nextYear) => {
        setMonthIndex(nextMonth);
        setYear(nextYear);
      },
      shiftPeriod: (delta) => {
        const date = new Date(year, monthIndex + delta, 1);
        setMonthIndex(date.getMonth());
        setYear(date.getFullYear());
      },
      toast,
      notify,
      checkedIn,
      checkedOut,
      checkInTime,
      checkOutTime,
      checkInAt,
      checkOutAt,
      checkIn: () => {
        const now = new Date();
        setCheckedIn(true);
        setCheckedOut(false);
        setCheckInAt(now.getTime());
        setCheckOutAt(null);
        setCheckInTime(now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }));
        setCheckOutTime(null);
        notify("Checked in for today.");
      },
      checkOut: () => {
        const now = new Date();
        setCheckedOut(true);
        setCheckOutAt(now.getTime());
        setCheckOutTime(now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }));
        notify("Checked out for today.");
      },
      employees: directory,
      addEmployee: (employee) => {
        const nextId = `EMP-${1024 + directory.length}`;
        setDirectory((current) => [...current, { ...employee, id: nextId, status: employee.status ?? "Active" }]);
        notify(`${employee.name} added to this workspace session.`);
      },
      leaveRequests: leaves,
      reviewLeave: (employee, status) => {
        setLeaves((current) => current.map((item) => (item.employee === employee ? { ...item, status } : item)));
        notify(`${employee}'s request ${status.toLowerCase()}.`);
      },
      addLeaveRequest: (request) => {
        setLeaves((current) => [
          { employee: employeeIdentity.name, initials: employeeIdentity.initials, status: "Pending", ...request },
          ...current,
        ]);
        notify("Leave request submitted for this session.");
      },
      profile,
      updateProfile: (next) => {
        setProfile(next);
        notify("Profile updated for this session.");
      },
      notifications,
      toggleNotification: (key) => {
        setNotifications((current) => ({ ...current, [key]: !current[key] }));
      },
      organization,
      updateOrganization: (next) => {
        setOrganization(next);
        notify("Organization details updated for this session.");
      },
    }),
    [monthIndex, year, toast, checkedIn, checkedOut, checkInTime, checkOutTime, checkInAt, checkOutAt, directory, leaves, profile, notifications, organization],
  );

  return <WorkspaceSessionContext.Provider value={value}>{children}</WorkspaceSessionContext.Provider>;
}

export function useWorkspaceSession() {
  const context = useContext(WorkspaceSessionContext);
  if (!context) throw new Error("useWorkspaceSession must be used within WorkspaceSessionProvider");
  return context;
}
