import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  changeEmployeePassword,
  createEmployee,
  getHrWorkspace,
  getSession,
  reviewLeave as reviewLeaveWithApi,
  saveEmployeeDocument,
  saveHrDocument,
} from "../lib/dayflowApi";
import type {
  CreateEmployeeRequest,
  LeaveRequest,
  LightweightEmployee,
  PublicEmployeeDocument,
  PublicHrDocument,
} from "../types/dayflow";
import { useDemoAuth } from "./DemoAuthContext";

export type EmployeeRecord = LightweightEmployee;
export type LeaveRecord = LeaveRequest;

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

type Toast = { message: string } | null;
type NewEmployee = Pick<CreateEmployeeRequest, "name" | "email" | "password" | "department" | "role">;
type Profile = { email: string; phone: string; location: string };
type Organization = { name: string; url: string; timezone: string; workWeek: string; country: string };
type NewLeaveRequest = Pick<LeaveRequest, "type" | "dates" | "duration">;

type WorkspaceSession = {
  employeeDocument: PublicEmployeeDocument | null;
  hrDocument: PublicHrDocument | null;
  periodLabel: string;
  monthIndex: number;
  year: number;
  setPeriod: (monthIndex: number, year: number) => void;
  shiftPeriod: (delta: number) => void;
  toast: Toast;
  notify: (message: string) => void;
  loading: boolean;
  checkedIn: boolean;
  checkedOut: boolean;
  checkInTime: string | null;
  checkOutTime: string | null;
  checkInAt: number | null;
  checkOutAt: number | null;
  checkIn: () => void;
  checkOut: () => void;
  employees: LightweightEmployee[];
  currentEmployee: LightweightEmployee | null;
  addEmployee: (employee: NewEmployee) => Promise<void>;
  leaveRequests: LeaveRequest[];
  reviewLeave: (requestId: string, status: "Approved" | "Declined") => void;
  addLeaveRequest: (request: NewLeaveRequest) => void;
  profile: Profile;
  updateProfile: (profile: Profile) => void;
  notifications: Record<string, boolean>;
  toggleNotification: (key: string) => void;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  toggleTwoFactor: () => void;
  organization: Organization;
  updateOrganization: (organization: Organization) => void;
  saveReportSchedule: (frequency: string, recipient: string) => void;
  runPayroll: () => void;
};

const WorkspaceSessionContext = createContext<WorkspaceSession | undefined>(undefined);

const EMPTY_ORGANIZATION: Organization = {
  name: "",
  url: "",
  timezone: "",
  workWeek: "",
  country: "",
};

const EMPLOYEE_NOTIFICATION_KEYS = {
  "Leave request updates": "leaveRequestUpdates",
  "Payroll notifications": "payrollNotifications",
  "Attendance reminders": "attendanceReminders",
  "Company announcements": "companyAnnouncements",
} as const;

const HR_NOTIFICATION_KEYS = {
  "Leave requests": "leaveRequests",
  "Attendance exceptions": "attendanceExceptions",
  "Payroll review": "payrollReview",
  "Scheduled reports": "scheduledReports",
} as const;

function employeeSummary(document: PublicEmployeeDocument): LightweightEmployee {
  const { profile } = document;
  return {
    id: profile.employment.employeeId,
    name: profile.name,
    initials: profile.initials,
    email: profile.email,
    department: profile.employment.department,
    role: profile.employment.role,
    status: profile.employment.status,
    manager: profile.employment.manager,
    joined: profile.employment.joined,
    phone: profile.phone,
    location: profile.location,
  };
}

function timeLabel(value: string | null): string | null {
  return value
    ? new Date(value).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })
    : null;
}

function elapsedLabel(start: string | null, end: string | null): string {
  if (!start) return "0h 00m";
  const milliseconds = Math.max(0, new Date(end ?? Date.now()).getTime() - new Date(start).getTime());
  const hours = Math.floor(milliseconds / 3_600_000);
  const minutes = Math.floor((milliseconds % 3_600_000) / 60_000);
  return `${hours}h ${String(minutes).padStart(2, "0")}m`;
}

function notificationRecord(
  document: PublicEmployeeDocument | null,
  hr: PublicHrDocument | null,
): Record<string, boolean> {
  if (document) {
    return Object.fromEntries(
      Object.entries(EMPLOYEE_NOTIFICATION_KEYS).map(([label, key]) => [label, document.settings.notifications[key]]),
    );
  }
  if (hr) {
    return Object.fromEntries(
      Object.entries(HR_NOTIFICATION_KEYS).map(([label, key]) => [label, hr.settings.notifications[key]]),
    );
  }
  return {};
}

function leaveDates(dates: string): { startDate: string; endDate: string } {
  const tokens = dates.match(/[A-Za-z]{3,9}|\d{1,2}/g) ?? [];
  const currentYear = new Date().getFullYear();
  const firstMonth = MONTHS.findIndex((month) => month.toLowerCase().startsWith((tokens[0] ?? "").toLowerCase()));
  const startDay = Number(tokens[1]);
  const secondMonthToken = tokens.length >= 4 ? tokens[2] : tokens[0];
  const endDayToken = tokens.length >= 4 ? tokens[3] : tokens[2] ?? tokens[1];
  const secondMonth = MONTHS.findIndex((month) => month.toLowerCase().startsWith((secondMonthToken ?? "").toLowerCase()));
  if (firstMonth < 0 || secondMonth < 0 || !Number.isInteger(startDay) || !Number.isInteger(Number(endDayToken))) {
    const today = new Date().toISOString().slice(0, 10);
    return { startDate: today, endDate: today };
  }
  const start = new Date(Date.UTC(currentYear, firstMonth, startDay));
  let endYear = currentYear;
  if (secondMonth < firstMonth) endYear += 1;
  const end = new Date(Date.UTC(endYear, secondMonth, Number(endDayToken)));
  return { startDate: start.toISOString().slice(0, 10), endDate: end.toISOString().slice(0, 10) };
}

export function WorkspaceSessionProvider({ children }: { children: ReactNode }) {
  const { user } = useDemoAuth();
  const now = new Date();
  const [employeeDocument, setEmployeeDocument] = useState<PublicEmployeeDocument | null>(null);
  const [hrDocument, setHrDocument] = useState<PublicHrDocument | null>(null);
  const [directory, setDirectory] = useState<LightweightEmployee[]>([]);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [monthIndex, setMonthIndex] = useState(now.getMonth());
  const [year, setYear] = useState(now.getFullYear());
  const [toast, setToast] = useState<Toast>(null);
  const [loading, setLoading] = useState(true);

  const notify = useCallback((message: string) => {
    setToast({ message });
    window.setTimeout(() => setToast(null), 2800);
  }, []);

  const loadWorkspace = useCallback(async () => {
    if (!user) {
      setEmployeeDocument(null);
      setHrDocument(null);
      setDirectory([]);
      setLeaves([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      if (user.role === "hr") {
        const workspace = await getHrWorkspace(user.userId);
        setHrDocument(workspace.hr);
        setEmployeeDocument(null);
        setDirectory(workspace.employees);
        setLeaves(workspace.leaveRequests);
        setMonthIndex(workspace.hr.period.monthIndex);
        setYear(workspace.hr.period.year);
      } else {
        const document = await getSession(user.userId);
        if (!("profile" in document)) throw new Error("The session is not an employee account.");
        setEmployeeDocument(document);
        setHrDocument(null);
        setDirectory([employeeSummary(document)]);
        setLeaves(document.leave.requests);
        const periodDate = new Date(`${document.attendance.summary.period} 1`);
        if (!Number.isNaN(periodDate.getTime())) {
          setMonthIndex(periodDate.getMonth());
          setYear(periodDate.getFullYear());
        }
      }
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not load the Dayflow workspace.");
    } finally {
      setLoading(false);
    }
  }, [notify, user]);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  const currentEmployee = useMemo(
    () => directory.find((employee) => employee.id === user?.employeeId) ?? null,
    [directory, user?.employeeId],
  );

  const attendance = employeeDocument?.attendance.today;
  const profile = employeeDocument
    ? {
        email: employeeDocument.profile.email,
        phone: employeeDocument.profile.phone,
        location: employeeDocument.profile.location,
      }
    : { email: "", phone: "", location: "" };
  const organization = hrDocument
    ? {
        name: hrDocument.organization.name,
        url: hrDocument.organization.url,
        timezone: hrDocument.organization.timezone,
        workWeek: hrDocument.organization.workWeek,
        country: hrDocument.organization.country,
      }
    : EMPTY_ORGANIZATION;
  const notifications = notificationRecord(employeeDocument, hrDocument);

  const persistPeriod = useCallback((nextMonth: number, nextYear: number) => {
    setMonthIndex(nextMonth);
    setYear(nextYear);
    const label = `${MONTHS[nextMonth]} ${nextYear}`;
    if (hrDocument && user) {
      const next = { ...hrDocument, period: { monthIndex: nextMonth, year: nextYear, label } };
      setHrDocument(next);
      void saveHrDocument(user.userId, next).then(setHrDocument).catch((error: unknown) => {
        notify(error instanceof Error ? error.message : "Could not save the reporting period.");
      });
    } else if (employeeDocument) {
      const next = {
        ...employeeDocument,
        attendance: {
          ...employeeDocument.attendance,
          summary: { ...employeeDocument.attendance.summary, period: label },
        },
      };
      setEmployeeDocument(next);
      void saveEmployeeDocument(employeeDocument.profile.employment.employeeId, next)
        .then(setEmployeeDocument)
        .catch((error: unknown) => notify(error instanceof Error ? error.message : "Could not save the period."));
    }
  }, [employeeDocument, hrDocument, notify, user]);

  const value = useMemo<WorkspaceSession>(() => ({
    employeeDocument,
    hrDocument,
    periodLabel: `${MONTHS[monthIndex]} ${year}`,
    monthIndex,
    year,
    setPeriod: persistPeriod,
    shiftPeriod: (delta) => {
      const date = new Date(year, monthIndex + delta, 1);
      persistPeriod(date.getMonth(), date.getFullYear());
    },
    toast,
    notify,
    loading,
    checkedIn: attendance?.checkedIn ?? false,
    checkedOut: attendance?.checkedOut ?? false,
    checkInTime: timeLabel(attendance?.checkInAt ?? null),
    checkOutTime: timeLabel(attendance?.checkOutAt ?? null),
    checkInAt: attendance?.checkInAt ? new Date(attendance.checkInAt).getTime() : null,
    checkOutAt: attendance?.checkOutAt ? new Date(attendance.checkOutAt).getTime() : null,
    checkIn: () => {
      if (!employeeDocument) return;
      const occurredAt = new Date().toISOString();
      const date = occurredAt.slice(0, 10);
      const checkIn = timeLabel(occurredAt);
      const record = {
        id: `ATT-${employeeDocument.profile.employment.employeeId.slice(4)}-${date.replaceAll("-", "")}`,
        date,
        day: new Date(occurredAt).toLocaleDateString("en-US", { weekday: "short" }),
        status: "Present" as const,
        checkIn,
        checkOut: null,
        hours: "0h 00m",
      };
      const history = [record, ...employeeDocument.attendance.history.filter((item) => item.date !== date)];
      const next: PublicEmployeeDocument = {
        ...employeeDocument,
        dashboard: {
          ...employeeDocument.dashboard,
          week: [record, ...employeeDocument.dashboard.week.filter((item) => item.date !== date)].slice(0, 7),
          activity: [{
            id: `ACT-${Date.now()}`,
            title: `Checked in at ${checkIn ?? ""}`,
            detail: "Today · Attendance",
            occurredAt,
            category: "attendance",
          }, ...employeeDocument.dashboard.activity],
        },
        attendance: {
          ...employeeDocument.attendance,
          history,
          today: {
            date,
            checkedIn: true,
            checkedOut: false,
            checkInAt: occurredAt,
            checkOutAt: null,
            hours: "0h 00m",
            status: "Present",
          },
        },
      };
      setEmployeeDocument(next);
      setDirectory([employeeSummary(next)]);
      void saveEmployeeDocument(next.profile.employment.employeeId, next).then(setEmployeeDocument).then(() => {
        notify("Checked in for today.");
      }).catch((error: unknown) => notify(error instanceof Error ? error.message : "Could not save check-in."));
    },
    checkOut: () => {
      if (!employeeDocument?.attendance.today.checkInAt) return;
      const occurredAt = new Date().toISOString();
      const today = employeeDocument.attendance.today;
      const hours = elapsedLabel(today.checkInAt, occurredAt);
      const checkOut = timeLabel(occurredAt);
      const updateRecord = (record: PublicEmployeeDocument["attendance"]["history"][number]) => (
        record.date === today.date ? { ...record, checkOut, hours } : record
      );
      const next: PublicEmployeeDocument = {
        ...employeeDocument,
        dashboard: {
          ...employeeDocument.dashboard,
          week: employeeDocument.dashboard.week.map(updateRecord),
          activity: [{
            id: `ACT-${Date.now()}`,
            title: `Checked out at ${checkOut ?? ""}`,
            detail: "Today · Attendance",
            occurredAt,
            category: "attendance",
          }, ...employeeDocument.dashboard.activity],
        },
        attendance: {
          ...employeeDocument.attendance,
          history: employeeDocument.attendance.history.map(updateRecord),
          today: { ...today, checkedOut: true, checkOutAt: occurredAt, hours },
        },
      };
      setEmployeeDocument(next);
      void saveEmployeeDocument(next.profile.employment.employeeId, next).then(setEmployeeDocument).then(() => {
        notify("Checked out for today.");
      }).catch((error: unknown) => notify(error instanceof Error ? error.message : "Could not save check-out."));
    },
    employees: directory,
    currentEmployee,
    addEmployee: async (employee) => {
      await createEmployee(employee);
      await loadWorkspace();
      notify(`${employee.name} added with employee login access.`);
    },
    leaveRequests: leaves,
    reviewLeave: (requestId, status) => {
      const request = leaves.find((item) => item.id === requestId);
      if (!request) {
        notify("The selected leave request could not be found.");
        return;
      }
      void reviewLeaveWithApi(request.employeeId, request.id, status, user?.name ?? "HR Administrator")
        .then(loadWorkspace)
        .then(() => notify(`${request.employee}'s request ${status.toLowerCase()}.`))
        .catch((error: unknown) => notify(error instanceof Error ? error.message : "Could not review the leave request."));
    },
    addLeaveRequest: (request) => {
      if (!employeeDocument) return;
      const submittedAt = new Date().toISOString();
      const dates = leaveDates(request.dates);
      const record: LeaveRequest = {
        id: `LR-${employeeDocument.profile.employment.employeeId.slice(4)}-${Date.now()}`,
        employeeId: employeeDocument.profile.employment.employeeId,
        employee: employeeDocument.profile.name,
        initials: employeeDocument.profile.initials,
        ...request,
        ...dates,
        reason: "Submitted from employee portal",
        submittedAt,
        reviewedAt: null,
        reviewedBy: null,
        status: "Pending",
      };
      const next: PublicEmployeeDocument = {
        ...employeeDocument,
        leave: { ...employeeDocument.leave, requests: [record, ...employeeDocument.leave.requests] },
        dashboard: {
          ...employeeDocument.dashboard,
          activity: [{
            id: `ACT-${Date.now()}`,
            title: `${record.type} request submitted`,
            detail: `Today · ${record.type}`,
            occurredAt: submittedAt,
            category: "leave",
          }, ...employeeDocument.dashboard.activity],
        },
      };
      setEmployeeDocument(next);
      setLeaves(next.leave.requests);
      void saveEmployeeDocument(next.profile.employment.employeeId, next).then(setEmployeeDocument).then(() => {
        notify("Leave request submitted.");
      }).catch((error: unknown) => notify(error instanceof Error ? error.message : "Could not save the leave request."));
    },
    profile,
    updateProfile: (nextProfile) => {
      if (!employeeDocument) return;
      const next: PublicEmployeeDocument = {
        ...employeeDocument,
        auth: { ...employeeDocument.auth, email: nextProfile.email },
        profile: { ...employeeDocument.profile, ...nextProfile },
      };
      setEmployeeDocument(next);
      setDirectory([employeeSummary(next)]);
      void saveEmployeeDocument(next.profile.employment.employeeId, next).then(setEmployeeDocument).then(() => {
        notify("Profile saved.");
      }).catch((error: unknown) => notify(error instanceof Error ? error.message : "Could not save the profile."));
    },
    notifications,
    toggleNotification: (label) => {
      if (employeeDocument && label in EMPLOYEE_NOTIFICATION_KEYS) {
        const key = EMPLOYEE_NOTIFICATION_KEYS[label as keyof typeof EMPLOYEE_NOTIFICATION_KEYS];
        const next: PublicEmployeeDocument = {
          ...employeeDocument,
          settings: {
            ...employeeDocument.settings,
            notifications: {
              ...employeeDocument.settings.notifications,
              [key]: !employeeDocument.settings.notifications[key],
            },
          },
        };
        setEmployeeDocument(next);
        void saveEmployeeDocument(next.profile.employment.employeeId, next).then(setEmployeeDocument)
          .catch((error: unknown) => notify(error instanceof Error ? error.message : "Could not save notification settings."));
      } else if (hrDocument && user && label in HR_NOTIFICATION_KEYS) {
        const key = HR_NOTIFICATION_KEYS[label as keyof typeof HR_NOTIFICATION_KEYS];
        const next: PublicHrDocument = {
          ...hrDocument,
          settings: {
            ...hrDocument.settings,
            notifications: { ...hrDocument.settings.notifications, [key]: !hrDocument.settings.notifications[key] },
          },
        };
        setHrDocument(next);
        void saveHrDocument(user.userId, next).then(setHrDocument)
          .catch((error: unknown) => notify(error instanceof Error ? error.message : "Could not save notification settings."));
      }
    },
    changePassword: async (currentPassword, newPassword) => {
      if (!employeeDocument) throw new Error("Employee data is unavailable.");
      const updated = await changeEmployeePassword(
        employeeDocument.profile.employment.employeeId,
        currentPassword,
        newPassword,
      );
      setEmployeeDocument(updated);
      notify("Password updated in your employee JSON file.");
    },
    toggleTwoFactor: () => {
      if (!employeeDocument) return;
      const next: PublicEmployeeDocument = {
        ...employeeDocument,
        settings: {
          ...employeeDocument.settings,
          security: {
            ...employeeDocument.settings.security,
            twoFactorEnabled: !employeeDocument.settings.security.twoFactorEnabled,
          },
        },
      };
      setEmployeeDocument(next);
      void saveEmployeeDocument(next.profile.employment.employeeId, next)
        .then(setEmployeeDocument)
        .then(() => notify(`Two-step verification ${next.settings.security.twoFactorEnabled ? "enabled" : "disabled"}.`))
        .catch((error: unknown) => notify(error instanceof Error ? error.message : "Could not save security settings."));
    },
    organization,
    updateOrganization: (nextOrganization) => {
      if (!hrDocument || !user) return;
      const next: PublicHrDocument = {
        ...hrDocument,
        organization: { ...hrDocument.organization, ...nextOrganization },
      };
      setHrDocument(next);
      void saveHrDocument(user.userId, next).then(setHrDocument).then(() => notify("Organization details saved."))
        .catch((error: unknown) => notify(error instanceof Error ? error.message : "Could not save organization details."));
    },
    saveReportSchedule: (frequency, recipient) => {
      if (!hrDocument || !user) return;
      const next: PublicHrDocument = {
        ...hrDocument,
        reports: {
          ...hrDocument.reports,
          scheduleOptions: {
            ...hrDocument.reports.scheduleOptions,
            defaultFrequency: frequency,
            defaultRecipient: recipient,
          },
        },
      };
      setHrDocument(next);
      void saveHrDocument(user.userId, next)
        .then(setHrDocument)
        .then(() => notify("Report schedule saved to the HR JSON file."))
        .catch((error: unknown) => notify(error instanceof Error ? error.message : "Could not save the report schedule."));
    },
    runPayroll: () => {
      if (!hrDocument || !user) return;
      const next: PublicHrDocument = {
        ...hrDocument,
        payroll: {
          ...hrDocument.payroll,
          current: { ...hrDocument.payroll.current, status: "Processing" },
        },
      };
      setHrDocument(next);
      void saveHrDocument(user.userId, next)
        .then(setHrDocument)
        .then(() => notify("Payroll status saved to the HR JSON file."))
        .catch((error: unknown) => notify(error instanceof Error ? error.message : "Could not update payroll."));
    },
  }), [
    attendance, currentEmployee, directory, employeeDocument, hrDocument, leaves, loadWorkspace, loading,
    monthIndex, notifications, notify, organization, persistPeriod, profile, toast, user, year,
  ]);

  return <WorkspaceSessionContext.Provider value={value}>{children}</WorkspaceSessionContext.Provider>;
}

export function useWorkspaceSession() {
  const context = useContext(WorkspaceSessionContext);
  if (!context) throw new Error("useWorkspaceSession must be used within WorkspaceSessionProvider");
  return context;
}
