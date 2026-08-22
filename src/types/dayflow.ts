export type AccountRole = "employee" | "hr";
export type EmploymentStatus = "Active" | "On Leave" | "Inactive";
export type AttendanceStatus = "Present" | "Late" | "Half-day" | "Absent" | "On Leave";
export type LeaveStatus = "Pending" | "Approved" | "Declined";
export type PayrollStatus = "Processing" | "Paid" | "Completed";

export interface AccountAuth {
  userId: string;
  name: string;
  email: string;
  password: string;
  role: AccountRole;
  lastLoginAt: string | null;
}

export type PublicAccountAuth = Omit<AccountAuth, "password">;

export interface EmployeeProfile {
  name: string;
  initials: string;
  email: string;
  phone: string;
  location: string;
  dateOfBirth: string;
  avatarUrl: string | null;
  employment: {
    employeeId: string;
    department: string;
    role: string;
    status: EmploymentStatus;
    manager: string;
    joined: string;
    employmentType: string;
    workLocation: string;
  };
  documents: Array<{
    id: string;
    name: string;
    status: "Verified" | "Pending";
    updatedAt: string;
  }>;
}

export interface LeaveBalance {
  type: string;
  remaining: number;
  total: number | null;
  used: number;
  tone: "paid" | "sick" | "unpaid";
}

export interface ActivityItem {
  id: string;
  title: string;
  detail: string;
  occurredAt: string;
  category: "attendance" | "leave" | "payroll" | "profile" | "employee";
}

export interface AttendanceRecord {
  id: string;
  date: string;
  day: string;
  status: AttendanceStatus;
  checkIn: string | null;
  checkOut: string | null;
  hours: string;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  employee: string;
  initials: string;
  type: string;
  startDate: string;
  endDate: string;
  dates: string;
  duration: string;
  reason: string;
  submittedAt: string;
  reviewedAt: string | null;
  reviewedBy: string | null;
  status: LeaveStatus;
}

export interface PayrollEntry {
  id: string;
  period: string;
  gross: number;
  deductions: number;
  net: number;
  currency: "INR";
  paidOn: string | null;
  status: PayrollStatus;
}

export interface EmployeeDocument {
  auth: AccountAuth & { role: "employee" };
  profile: EmployeeProfile;
  dashboard: {
    leaveBalances: LeaveBalance[];
    week: AttendanceRecord[];
    activity: ActivityItem[];
  };
  attendance: {
    summary: {
      period: string;
      daysPresent: number;
      workingDays: number;
      averageHours: string;
      attendanceRate: number;
    };
    history: AttendanceRecord[];
    today: {
      date: string;
      checkedIn: boolean;
      checkedOut: boolean;
      checkInAt: string | null;
      checkOutAt: string | null;
      hours: string;
      status: AttendanceStatus | "Not checked in";
    };
  };
  leave: {
    balances: LeaveBalance[];
    requests: LeaveRequest[];
  };
  payroll: {
    details: {
      annualCtc: number;
      monthlyGross: number;
      totalDeductions: number;
      nextPayday: string;
      currency: "INR";
      bankAccountLast4: string;
      taxRegime: string;
    };
    history: PayrollEntry[];
  };
  settings: {
    notifications: {
      leaveRequestUpdates: boolean;
      payrollNotifications: boolean;
      attendanceReminders: boolean;
      companyAnnouncements: boolean;
    };
    security: {
      passwordUpdatedAt: string;
      twoFactorEnabled: boolean;
      activeSessions: number;
    };
  };
}

export interface LightweightEmployee {
  id: string;
  name: string;
  initials: string;
  email: string;
  department: string;
  role: string;
  status: EmploymentStatus;
  manager: string;
  joined: string;
  phone: string;
  location: string;
}

export interface HrDocument {
  auth: AccountAuth & { role: "hr" };
  organization: {
    name: string;
    legalName: string;
    url: string;
    timezone: string;
    workWeek: string;
    country: string;
    currency: "INR";
    employeeCount: number;
  };
  period: {
    monthIndex: number;
    year: number;
    label: string;
  };
  dashboard: {
    metrics: Array<{ key: string; label: string; value: number; detail: string }>;
    weeklyChart: Array<{ day: string; present: number; absent: number; leave: number }>;
    activity: ActivityItem[];
  };
  attendance: {
    summary: {
      date: string;
      present: number;
      late: number;
      absent: number;
      onLeave: number;
      attendanceRate: number;
    };
    employees: Array<{
      employeeId: string;
      name: string;
      department: string;
      checkIn: string | null;
      checkOut: string | null;
      hours: string;
      status: AttendanceStatus;
    }>;
  };
  leave: {
    summary: {
      pending: number;
      approvedThisMonth: number;
      approvedDaysThisMonth: number;
      onLeaveToday: number;
      departmentsCovered: number;
    };
  };
  payroll: {
    current: {
      period: string;
      status: string;
      employeeCount: number;
      completionPercent: number;
      recordsToReview: number;
      scheduledFor: string;
      gross: number;
      deductions: number;
      net: number;
      currency: "INR";
    };
    history: Array<{
      id: string;
      period: string;
      employeeCount: number;
      gross: number;
      net: number;
      currency: "INR";
      status: PayrollStatus;
      completedAt: string;
    }>;
  };
  reports: {
    catalog: Array<{ id: string; title: string; description: string }>;
    recentlyGenerated: Array<{
      id: string;
      title: string;
      period: string;
      generatedBy: string;
      createdAt: string;
      format: "csv" | "pdf";
    }>;
    scheduleOptions: {
      frequencies: string[];
      recipients: string[];
      defaultFrequency: string;
      defaultRecipient: string;
      nextDeliveryAt: string | null;
    };
  };
  accessGroups: Array<{
    id: string;
    name: string;
    description: string;
    members: Array<{ userId: string; name: string }>;
    permissions: string[];
  }>;
  settings: {
    workspace: {
      locale: string;
      dateFormat: string;
      fiscalYearStartsIn: string;
    };
    notifications: {
      leaveRequests: boolean;
      attendanceExceptions: boolean;
      payrollReview: boolean;
      scheduledReports: boolean;
    };
  };
}

export type PublicEmployeeDocument = Omit<EmployeeDocument, "auth"> & {
  auth: PublicAccountAuth & { role: "employee" };
};

export type PublicHrDocument = Omit<HrDocument, "auth"> & {
  auth: PublicAccountAuth & { role: "hr" };
};

export type SessionDocument = PublicEmployeeDocument | PublicHrDocument;

export interface LoginRequest {
  email: string;
  password: string;
  role?: AccountRole;
}

export interface LoginResponse {
  user: PublicAccountAuth;
  document: SessionDocument;
}

export interface HrWorkspaceResponse {
  hr: PublicHrDocument;
  employees: LightweightEmployee[];
  leaveRequests: LeaveRequest[];
}

export interface CreateEmployeeRequest {
  name: string;
  email: string;
  password: string;
  department: string;
  role: string;
}

export interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}
