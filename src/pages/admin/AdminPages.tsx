import { useEffect, useMemo, useRef, useState } from "react";
import {
  Banknote,
  CalendarCheck,
  Check,
  ChevronRight,
  CircleDollarSign,
  Download,
  FileBarChart,
  Filter,
  Search,
  Send,
  Settings2,
  ShieldCheck,
  UserCheck,
  UserPlus,
  UsersRound,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { ActivityList, DataTable, EmptyState, Metric, PageHeading, Panel, StatusBadge, TableMenu } from "../../components/dashboard/DashboardUI";
import { Modal } from "../../components/ui/Modal";
import { downloadText } from "../../lib/download";
import { useWorkspaceSession, type EmployeeRecord, type LeaveRecord } from "../../context/WorkspaceSessionContext";

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

function formatInr(value: number | undefined) {
  return inrFormatter.format(value ?? 0);
}

export function AdminDashboard() {
  const navigate = useNavigate();
  const { hrDocument, leaveRequests, reviewLeave, periodLabel, employees } = useWorkspaceSession();
  const [reviewing, setReviewing] = useState<LeaveRecord | null>(null);
  const pending = leaveRequests.filter((request) => request.status === "Pending");
  const chart = hrDocument?.dashboard.weeklyChart ?? [];
  const maxAttendance = Math.max(1, ...chart.map((day) => Math.max(day.present, day.absent, day.leave)));
  const metrics = (hrDocument?.dashboard.metrics ?? []).map((metric) => {
    const key = `${metric.key} ${metric.label}`.toLowerCase();
    if (key.includes("pending")) return { ...metric, value: pending.length };
    if (key.includes("employee") || key.includes("workforce") || key.includes("headcount")) {
      return { ...metric, value: employees.length };
    }
    return metric;
  });
  const metricIcons = [UsersRound, CalendarCheck, ShieldCheck, FileBarChart];

  return (
    <>
      <PageHeading title={`Good morning, ${hrDocument?.auth.name.split(" ")[0] ?? ""}`} description="Here's what's happening across your organization." action={<button className="primary-button" onClick={() => navigate("/admin/employees")}><UserPlus size={16} /> Add employee</button>} />
      <div className="metric-grid four">
        {metrics.map((metric, index) => {
          const Icon = metricIcons[index % metricIcons.length];
          return <Metric key={metric.key} label={metric.label} value={String(metric.value)} detail={metric.detail} icon={<Icon size={16} />} />;
        })}
      </div>
      <div className="admin-dashboard-grid">
        <Panel title="Attendance Overview" subtitle={`Workforce attendance · ${periodLabel}`} action={<button className="text-button" onClick={() => navigate("/admin/reports")}>View report <ChevronRight size={14} /></button>}>
          <div className="attendance-chart">
            <div className="chart-y"><span>{maxAttendance}</span><span>{Math.round(maxAttendance / 2)}</span><span>0</span></div>
            <div className="chart-plot">
              <div className="chart-bars">
                {chart.map((day) => (
                  <div className="bar-group" key={day.day}>
                    <div className="bar-track"><div className="bar-present" style={{ height: `${(day.present / maxAttendance) * 100}%` }} /><div className="bar-leave" style={{ height: `${(day.leave / maxAttendance) * 100}%` }} /></div>
                    <span>{day.day}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="chart-legend"><span><i className="present" />Present</span><span><i className="leave" />On leave</span><span><i className="absent" />Absent</span></div>
        </Panel>
        <Panel title="Recent HR Activity">
          <ActivityList
            items={hrDocument?.dashboard.activity ?? []}
            onSelect={(item) => {
              const category = hrDocument?.dashboard.activity.find((activity) =>
                activity.title === item.title && activity.detail === item.detail
              )?.category;
              if (category === "leave") navigate("/admin/leave");
              else if (category === "payroll") navigate("/admin/payroll");
              else if (category === "attendance") navigate("/admin/attendance");
              else navigate("/admin/employees");
            }}
          />
        </Panel>
        <Panel title="Pending Leave Requests" subtitle={`${pending.length} requests need review`} className="admin-wide" action={<button className="text-button" onClick={() => navigate("/admin/leave")}>View all <ChevronRight size={14} /></button>}>
          <LeaveTable requests={pending} onReview={setReviewing} />
        </Panel>
      </div>
      <LeaveReviewModal request={reviewing} onClose={() => setReviewing(null)} onReview={reviewLeave} />
    </>
  );
}

export function AdminEmployees() {
  const { employees, addEmployee, notify, monthIndex, year } = useWorkspaceSession();
  const [query, setQuery] = useState("");
  const [department, setDepartment] = useState("all");
  const [status, setStatus] = useState("all");
  const [role, setRole] = useState("all");
  const [sortKey, setSortKey] = useState<"name" | "id" | "department" | "role" | "status">("name");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [viewing, setViewing] = useState<EmployeeRecord | null>(null);
  const filterRef = useRef<HTMLDivElement>(null);

  const departments = useMemo(() => [...new Set(employees.map((employee) => employee.department))], [employees]);
  const statuses = useMemo(() => [...new Set(employees.map((employee) => employee.status))], [employees]);
  const roles = useMemo(() => [...new Set(employees.map((employee) => employee.role))], [employees]);

  const filtered = employees
    .filter((employee) => {
      const haystack = `${employee.name} ${employee.department} ${employee.id} ${employee.role}`.toLowerCase();
      return haystack.includes(query.trim().toLowerCase())
        && (department === "all" || employee.department === department)
        && (status === "all" || employee.status === status)
        && (role === "all" || employee.role === role);
    })
    .sort((a, b) => a[sortKey].localeCompare(b[sortKey]));

  const activeFilterCount = [department, status, role].filter((value) => value !== "all").length;
  const newThisMonth = employees.filter((employee) => {
    const joined = new Date(employee.joined);
    return !Number.isNaN(joined.getTime()) && joined.getMonth() === monthIndex && joined.getFullYear() === year;
  });
  const onboarding = employees.filter((employee) => employee.status !== "Active");
  const newDepartments = new Set(newThisMonth.map((employee) => employee.department)).size;

  useEffect(() => {
    if (!filtersOpen) return;
    const close = (event: PointerEvent) => {
      if (!filterRef.current?.contains(event.target as Node)) setFiltersOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setFiltersOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [filtersOpen]);

  return (
    <div className="employees-page">
      <PageHeading
        title="Employees"
        description="Manage your organization's people and employment records."
        action={<button className="primary-button" onClick={() => setAdding(true)}><UserPlus size={16} /> Add employee</button>}
      />
      <div className="metric-grid three">
        <Metric label="Total workforce" value={String(employees.length)} detail={`${employees.filter((employee) => employee.status === "Active").length} active in this directory`} icon={<UsersRound size={16} />} />
        <Metric label="New this month" value={String(newThisMonth.length)} detail={`${newDepartments} departments represented`} icon={<UserPlus size={16} />} />
        <Metric label="Open onboarding" value={String(onboarding.length)} detail="Based on current directory status" icon={<UserCheck size={16} />} />
      </div>
      <Panel className="directory-panel" title="Employee directory" subtitle={`${filtered.length} of ${employees.length} people`}>
        <div className="directory-toolbar">
          <div className="search-box">
            <Search size={15} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search employees, departments..." />
          </div>
          <select className="inline-select" value={sortKey} onChange={(event) => setSortKey(event.target.value as typeof sortKey)} aria-label="Sort employees">
            <option value="name">Sort by name</option>
            <option value="id">Sort by ID</option>
            <option value="department">Sort by department</option>
            <option value="role">Sort by role</option>
            <option value="status">Sort by status</option>
          </select>
          <div className="filter-wrap" ref={filterRef}>
            <button type="button" className={`secondary-button filter-button${activeFilterCount ? " is-active" : ""}`} onClick={() => setFiltersOpen((open) => !open)} aria-expanded={filtersOpen}>
              <Filter size={15} /> Filter
              {activeFilterCount > 0 && <span className="filter-count">{activeFilterCount}</span>}
            </button>
            {filtersOpen && (
              <div className="filter-popover" role="dialog" aria-label="Filter employees">
                <label>
                  <span>Department</span>
                  <select value={department} onChange={(event) => setDepartment(event.target.value)}>
                    <option value="all">All departments</option>
                    {departments.map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                </label>
                <label>
                  <span>Employment status</span>
                  <select value={status} onChange={(event) => setStatus(event.target.value)}>
                    <option value="all">All statuses</option>
                    {statuses.map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                </label>
                <label>
                  <span>Role</span>
                  <select value={role} onChange={(event) => setRole(event.target.value)}>
                    <option value="all">All roles</option>
                    {roles.map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                </label>
                {activeFilterCount > 0 && (
                  <button type="button" className="text-button" onClick={() => { setDepartment("all"); setStatus("all"); setRole("all"); }}>Clear filters</button>
                )}
              </div>
            )}
          </div>
        </div>
        <DataTable className="employees-table" headers={["Employee", "Employee ID", "Department", "Role", "Status", "Actions"]}>
          {filtered.map((employee) => (
            <tr key={employee.id}>
              <td>
                <button type="button" className="person-cell person-link" onClick={() => setViewing(employee)}>
                  <span>{employee.name.split(" ").map((part) => part[0]).join("")}</span>
                  <strong>{employee.name}</strong>
                </button>
              </td>
              <td><span className="employee-id">{employee.id}</span></td>
              <td>{employee.department}</td>
              <td>{employee.role}</td>
              <td><StatusBadge status={employee.status} /></td>
              <td>
                <TableMenu items={[
                  { label: "View profile", onSelect: () => setViewing(employee) },
                  { label: "Copy employee ID", onSelect: () => { void navigator.clipboard.writeText(employee.id); notify("Employee ID copied."); } },
                ]} />
              </td>
            </tr>
          ))}
        </DataTable>
        {!filtered.length && <EmptyState title="No employees found" description="Try a different name, department, or filter." icon={<Search size={22} />} />}
        {filtered.length > 0 && <div className="directory-footer">Showing {filtered.length} of {employees.length} employees</div>}
      </Panel>
      <AddEmployeeModal open={adding} onClose={() => setAdding(false)} onAdd={async (employee) => { await addEmployee(employee); setAdding(false); }} />
      <EmployeeDetailModal employee={viewing} onClose={() => setViewing(null)} />
    </div>
  );
}

export function AdminAttendance() {
  const { hrDocument, employees, periodLabel, notify } = useWorkspaceSession();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [viewing, setViewing] = useState<EmployeeRecord | null>(null);

  const attendance = hrDocument?.attendance;
  const allRows = (attendance?.employees ?? []).map((record) => ({
    ...record,
    employee: employees.find((employee) => employee.id === record.employeeId) ?? null,
  }));
  const statuses = [...new Set(allRows.map((row) => row.status))];
  const rows = allRows.filter((row) => {
    const haystack = `${row.employee?.name ?? row.name} ${row.employee?.department ?? row.department} ${row.status}`.toLowerCase();
    return haystack.includes(query.trim().toLowerCase()) && (status === "all" || row.status === status);
  });

  const exportReport = () => {
    const lines = ["Employee,Department,Check in,Check out,Hours,Status", ...rows.map((row) => `${row.employee?.name ?? row.name},${row.employee?.department ?? row.department},${row.checkIn ?? "—"},${row.checkOut ?? "—"},${row.hours},${row.status}`)];
    downloadText(`attendance-${periodLabel.replace(" ", "-").toLowerCase()}.csv`, lines.join("\n"));
    notify("Attendance report downloaded.");
  };

  return (
    <>
      <PageHeading title="Attendance" description="Monitor attendance and resolve time-record exceptions." action={<button className="secondary-button" onClick={exportReport}><Download size={17} /> Export report</button>} />
      <div className="metric-grid four">
        <Metric label="Present" value={String(attendance?.summary.present ?? 0)} detail={`${attendance?.summary.attendanceRate ?? 0}% attendance`} />
        <Metric label="Late arrivals" value={String(attendance?.summary.late ?? 0)} detail={attendance?.summary.date ?? periodLabel} />
        <Metric label="Absent" value={String(attendance?.summary.absent ?? 0)} detail={attendance?.summary.date ?? periodLabel} />
        <Metric label="On leave" value={String(attendance?.summary.onLeave ?? 0)} detail={attendance?.summary.date ?? periodLabel} />
      </div>
      <Panel title="Today's attendance" subtitle={attendance?.summary.date ?? periodLabel}>
        <div className="directory-toolbar" style={{ padding: "0 0 16px" }}>
          <div className="search-box">
            <Search size={15} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search employees..." />
          </div>
          <select className="inline-select" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="all">All statuses</option>
            {statuses.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </div>
        <DataTable headers={["Employee", "Department", "Check in", "Check out", "Hours", "Status", ""]}>
          {rows.map((row) => (
            <tr key={row.employeeId}>
              <td><strong>{row.employee?.name ?? row.name}</strong></td>
              <td>{row.employee?.department ?? row.department}</td>
              <td>{row.checkIn ?? "—"}</td>
              <td>{row.checkOut ?? "—"}</td>
              <td>{row.hours}</td>
              <td><StatusBadge status={row.status} /></td>
              <td><TableMenu items={[{ label: "View employee", onSelect: () => setViewing(row.employee) }]} /></td>
            </tr>
          ))}
        </DataTable>
        {!rows.length && <EmptyState title="No attendance records" description="Try a different search or status filter." icon={<Search size={22} />} />}
      </Panel>
      <EmployeeDetailModal employee={viewing} onClose={() => setViewing(null)} />
    </>
  );
}

export function AdminLeave() {
  const { hrDocument, leaveRequests, reviewLeave } = useWorkspaceSession();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [reviewing, setReviewing] = useState<LeaveRecord | null>(null);
  const filtered = leaveRequests.filter((request) => {
    const haystack = `${request.employee} ${request.type} ${request.status}`.toLowerCase();
    return haystack.includes(query.trim().toLowerCase()) && (status === "all" || request.status === status);
  });
  const summary = hrDocument?.leave.summary;
  const pendingRequests = leaveRequests.filter((request) => request.status === "Pending");
  const oldestPending = pendingRequests.reduce<number | null>((oldest, request) => {
    const submitted = new Date(request.submittedAt).getTime();
    if (Number.isNaN(submitted)) return oldest;
    return oldest === null ? submitted : Math.min(oldest, submitted);
  }, null);
  const oldestPendingDays = oldestPending === null
    ? 0
    : Math.max(0, Math.floor((Date.now() - oldestPending) / 86_400_000));

  return (
    <>
      <PageHeading title="Leave Requests" description="Review requests and keep team coverage on track." />
      <div className="metric-grid three">
        <Metric label="Pending" value={String(pendingRequests.length)} detail={`Oldest is ${oldestPendingDays} days`} />
        <Metric label="Approved this month" value={String(summary?.approvedThisMonth ?? 0)} detail={`${summary?.approvedDaysThisMonth ?? 0} total leave days`} />
        <Metric label="On leave today" value={String(summary?.onLeaveToday ?? 0)} detail={`Across ${summary?.departmentsCovered ?? 0} departments`} />
      </div>
      <Panel title="Needs review" subtitle="Requests are ordered by submission date">
        <div className="directory-toolbar" style={{ padding: "0 0 16px" }}>
          <div className="search-box">
            <Search size={15} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search leave requests..." />
          </div>
          <select className="inline-select" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="all">All statuses</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Declined">Declined</option>
          </select>
        </div>
        <LeaveTable requests={filtered} expanded onReview={setReviewing} />
        {!filtered.length && <EmptyState title="No leave requests" description="Try a different name or status." icon={<Search size={22} />} />}
      </Panel>
      <LeaveReviewModal request={reviewing} onClose={() => setReviewing(null)} onReview={reviewLeave} />
    </>
  );
}

export function AdminPayroll() {
  const { hrDocument, periodLabel, notify, runPayroll } = useWorkspaceSession();
  const [runOpen, setRunOpen] = useState(false);
  const current = hrDocument?.payroll.current;
  const history = hrDocument?.payroll.history ?? [];

  return (
    <>
      <PageHeading title="Payroll" description="Prepare and monitor organization-wide payroll." action={<button className="primary-button" onClick={() => setRunOpen(true)}><Send size={17} /> Run payroll</button>} />
      <Panel className="payroll-admin-banner">
        <div><span>{current?.period ?? periodLabel} payroll</span><h2>{current?.status ?? "—"}</h2><p>{current?.employeeCount ?? 0} employees · Scheduled for {current?.scheduledFor ?? "—"}</p></div>
        <div className="payroll-progress"><div><span>Payroll completion</span><strong>{current?.completionPercent ?? 0}%</strong></div><i><span style={{ width: `${current?.completionPercent ?? 0}%` }} /></i><small>{current?.recordsToReview ?? 0} employee records require review</small></div>
      </Panel>
      <div className="metric-grid three"><Metric label="Gross payroll" value={formatInr(current?.gross)} detail={current?.period ?? periodLabel} icon={<CircleDollarSign size={18} />} /><Metric label="Deductions" value={formatInr(current?.deductions)} detail={current?.period ?? periodLabel} icon={<Banknote size={18} />} /><Metric label="Net payable" value={formatInr(current?.net)} detail={`Scheduled ${current?.scheduledFor ?? "—"}`} icon={<Check size={18} />} /></div>
      <Panel title="Recent payroll runs">
        <DataTable headers={["Pay period", "Employees", "Gross payroll", "Net payable", "Status", ""]}>
          {history.map((item) => (
            <tr key={item.id}>
              <td><strong>{item.period}</strong></td>
              <td>{item.employeeCount}</td>
              <td>{formatInr(item.gross)}</td>
              <td>{formatInr(item.net)}</td>
              <td><StatusBadge status={item.status} /></td>
              <td>
                <TableMenu items={[{
                  label: "Download summary",
                  onSelect: () => {
                    downloadText(`${item.period.replace(" ", "-").toLowerCase()}-payroll.txt`, `${item.period}\nEmployees: ${item.employeeCount}\nGross: ${formatInr(item.gross)}\nNet: ${formatInr(item.net)}\nStatus: ${item.status}`);
                    notify("Payroll summary downloaded.");
                  },
                }]} />
              </td>
            </tr>
          ))}
        </DataTable>
      </Panel>
      <Modal
        open={runOpen}
        title="Review payroll run"
        description="Continuing updates the payroll status in the HR JSON file."
        onClose={() => setRunOpen(false)}
        footer={
          <>
            <button type="button" className="secondary-button" onClick={() => setRunOpen(false)}>Cancel</button>
            <button type="button" className="primary-button" onClick={() => { runPayroll(); setRunOpen(false); }}>Continue</button>
          </>
        }
      >
        <div className="detail-list">
          <p><span>Period</span><strong>{periodLabel}</strong></p>
          <p><span>Employees</span><strong>{current?.employeeCount ?? 0}</strong></p>
          <p><span>Net payable</span><strong>{formatInr(current?.net)}</strong></p>
        </div>
      </Modal>
    </>
  );
}

export function AdminReports() {
  const { hrDocument, employees, leaveRequests, periodLabel, notify, saveReportSchedule } = useWorkspaceSession();
  const [openReport, setOpenReport] = useState<string | null>(null);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [frequency, setFrequency] = useState("");
  const [recipient, setRecipient] = useState("");
  const reports = hrDocument?.reports.catalog ?? [];
  const recentlyGenerated = hrDocument?.reports.recentlyGenerated ?? [];
  const scheduleOptions = hrDocument?.reports.scheduleOptions;
  const reportIcon = (report: (typeof reports)[number]) => {
    const key = `${report.id} ${report.title}`.toLowerCase();
    if (key.includes("attendance")) return CalendarCheck;
    if (key.includes("payroll") || key.includes("cost")) return Banknote;
    if (key.includes("leave")) return FileBarChart;
    return UsersRound;
  };
  const reportBody = (report: (typeof reports)[number] | undefined) => {
    const key = `${report?.id ?? ""} ${report?.title ?? ""}`.toLowerCase();
    const attendance = hrDocument?.attendance.summary;
    const payroll = hrDocument?.payroll.current;
    const leave = hrDocument?.leave.summary;
    if (key.includes("attendance")) return `${attendance?.present ?? 0} present · ${attendance?.attendanceRate ?? 0}% attendance · ${attendance?.onLeave ?? 0} on leave.`;
    if (key.includes("payroll") || key.includes("cost")) return `Gross payroll ${formatInr(payroll?.gross)} · Deductions ${formatInr(payroll?.deductions)} · Net payable ${formatInr(payroll?.net)}.`;
    if (key.includes("leave")) return `${leaveRequests.filter((request) => request.status === "Pending").length} pending requests · ${leave?.approvedThisMonth ?? 0} approved this month · ${leave?.approvedDaysThisMonth ?? 0} leave days used.`;
    return `${employees.length} employees across ${new Set(employees.map((employee) => employee.department)).size} departments.`;
  };

  return (
    <>
      <PageHeading title="Reports" description="Turn people operations data into clear decisions." action={<button className="secondary-button" onClick={() => { setFrequency(scheduleOptions?.defaultFrequency ?? ""); setRecipient(scheduleOptions?.defaultRecipient ?? ""); setScheduleOpen(true); }}><Settings2 size={17} /> Schedule reports</button>} />
      <div className="report-grid">
        {reports.map((report) => {
          const Icon = reportIcon(report);
          return (
          <Panel key={report.id} className="report-card">
            <div className="report-icon"><Icon size={21} /></div>
            <h2>{report.title}</h2>
            <p>{report.description}</p>
            <button className="text-button" onClick={() => setOpenReport(report.id)}>Open report <ChevronRight size={15} /></button>
          </Panel>
          );
        })}
      </div>
      <Panel title="Recently generated">
        <DataTable headers={["Report", "Period", "Generated by", "Created", ""]}>
          {recentlyGenerated.map((report) => (
            <tr key={report.id}>
              <td><strong>{report.title}</strong></td><td>{report.period}</td><td>{report.generatedBy}</td><td>{report.createdAt}</td>
              <td><button className="icon-button" aria-label={`Download ${report.title}`} onClick={() => { downloadText(`${report.id}.${report.format}`, `${report.title}\nPeriod: ${report.period}\nGenerated by ${report.generatedBy}\nCreated: ${report.createdAt}`); notify("Report downloaded."); }}><Download size={17} /></button></td>
            </tr>
          ))}
        </DataTable>
      </Panel>
      <Modal
        open={Boolean(openReport)}
        title={reports.find((report) => report.id === openReport)?.title ?? "Report"}
        description={`${periodLabel} · Generated from current workspace data`}
        onClose={() => setOpenReport(null)}
        footer={<button type="button" className="secondary-button" onClick={() => setOpenReport(null)}>Close</button>}
      >
        <p className="modal-copy">{reportBody(reports.find((report) => report.id === openReport))}</p>
      </Modal>
      <Modal
        open={scheduleOpen}
        title="Schedule reports"
        description="Choose the defaults stored in the HR JSON file."
        onClose={() => setScheduleOpen(false)}
        footer={
          <>
            <button type="button" className="secondary-button" onClick={() => setScheduleOpen(false)}>Cancel</button>
            <button type="button" className="primary-button" onClick={() => { saveReportSchedule(frequency, recipient); setScheduleOpen(false); }}>Save schedule</button>
          </>
        }
      >
        <label className="field">
          <span>Frequency</span>
          <select value={frequency} onChange={(event) => setFrequency(event.target.value)}>
            {(scheduleOptions?.frequencies ?? []).map((frequency) => <option key={frequency}>{frequency}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Recipient</span>
          <select value={recipient} onChange={(event) => setRecipient(event.target.value)}>
            {(scheduleOptions?.recipients ?? []).map((recipient) => <option key={recipient}>{recipient}</option>)}
          </select>
        </label>
      </Modal>
    </>
  );
}

export { AdminSettings } from "./AdminSettingsPage";

function LeaveTable({
  requests,
  expanded = false,
  onReview,
}: {
  requests: LeaveRecord[];
  expanded?: boolean;
  onReview: (request: LeaveRecord) => void;
}) {
  return (
    <DataTable headers={expanded ? ["Employee", "Type", "Dates", "Duration", "Status", "Action"] : ["Employee", "Type", "Dates", "Status", "Action"]}>
      {requests.map((request) => (
        <tr key={`${request.employee}-${request.dates}`}>
          <td><div className="person-cell"><span>{request.initials}</span><strong>{request.employee}</strong></div></td>
          <td>{request.type}</td>
          <td>{request.dates}</td>
          {expanded && <td>{request.duration}</td>}
          <td><StatusBadge status={request.status} /></td>
          <td><button className="review-button" onClick={() => onReview(request)}>{request.status === "Pending" ? "Review" : "View"}</button></td>
        </tr>
      ))}
    </DataTable>
  );
}

function LeaveReviewModal({
  request,
  onClose,
  onReview,
}: {
  request: LeaveRecord | null;
  onClose: () => void;
  onReview: (requestId: string, status: "Approved" | "Declined") => void;
}) {
  return (
    <Modal
      open={Boolean(request)}
      title={request ? `${request.employee}` : "Leave request"}
      description={request ? `${request.type} · ${request.dates}` : undefined}
      onClose={onClose}
      footer={request?.status === "Pending" ? (
        <>
          <button type="button" className="secondary-button" onClick={onClose}>Cancel</button>
          <button type="button" className="secondary-button" onClick={() => { if (request) onReview(request.id, "Declined"); onClose(); }}>Decline</button>
          <button type="button" className="primary-button" onClick={() => { if (request) onReview(request.id, "Approved"); onClose(); }}>Approve</button>
        </>
      ) : (
        <button type="button" className="secondary-button" onClick={onClose}>Close</button>
      )}
    >
      {request && (
        <div className="detail-list">
          <p><span>Employee</span><strong>{request.employee}</strong></p>
          <p><span>Type</span><strong>{request.type}</strong></p>
          <p><span>Dates</span><strong>{request.dates}</strong></p>
          <p><span>Duration</span><strong>{request.duration}</strong></p>
          <p><span>Status</span><StatusBadge status={request.status} /></p>
          <small className="session-note">Approval status is saved to the employee JSON file.</small>
        </div>
      )}
    </Modal>
  );
}

function EmployeeDetailModal({ employee, onClose }: { employee: EmployeeRecord | null; onClose: () => void }) {
  return (
    <Modal
      open={Boolean(employee)}
      title={employee?.name ?? "Employee"}
      description={employee ? `${employee.id} · ${employee.role}` : undefined}
      onClose={onClose}
      footer={<button type="button" className="secondary-button" onClick={onClose}>Close</button>}
    >
      {employee && (
        <div className="detail-list">
          <p><span>Email</span><strong>{employee.email}</strong></p>
          <p><span>Department</span><strong>{employee.department}</strong></p>
          <p><span>Role</span><strong>{employee.role}</strong></p>
          <p><span>Status</span><StatusBadge status={employee.status} /></p>
        </div>
      )}
    </Modal>
  );
}

function AddEmployeeModal({
  open,
  onClose,
  onAdd,
}: {
  open: boolean;
  onClose: () => void;
  onAdd: (employee: { name: string; email: string; password: string; department: string; role: string }) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("demo123");
  const [department, setDepartment] = useState("");
  const [role, setRole] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    const nextErrors: Record<string, string> = {};
    if (!name.trim()) nextErrors.name = "Enter a name.";
    if (!email.includes("@")) nextErrors.email = "Enter a valid work email.";
    if (password.length < 4) nextErrors.password = "Use at least 4 characters.";
    if (!department.trim()) nextErrors.department = "Enter a department.";
    if (!role.trim()) nextErrors.role = "Enter a role.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    setSaving(true);
    try {
      await onAdd({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        department: department.trim(),
        role: role.trim(),
      });
      setName("");
      setEmail("");
      setPassword("demo123");
      setDepartment("");
      setRole("");
      setErrors({});
    } catch {
      setErrors({ email: "That email is already in the database." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      title="Add employee"
      description="Creates an employee record and a local login account."
      onClose={onClose}
      footer={
        <>
          <button type="button" className="secondary-button" onClick={onClose}>Cancel</button>
          <button type="button" className="primary-button" onClick={submit} disabled={saving}>{saving ? "Saving..." : "Add to directory"}</button>
        </>
      }
    >
      <label className="field">
        <span>Full name</span>
        <input value={name} onChange={(event) => setName(event.target.value)} />
        {errors.name && <small className="field-error">{errors.name}</small>}
      </label>
      <label className="field">
        <span>Work email</span>
        <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
        {errors.email && <small className="field-error">{errors.email}</small>}
      </label>
      <label className="field">
        <span>Temporary password</span>
        <input type="text" value={password} onChange={(event) => setPassword(event.target.value)} />
        {errors.password && <small className="field-error">{errors.password}</small>}
      </label>
      <label className="field">
        <span>Department</span>
        <input value={department} onChange={(event) => setDepartment(event.target.value)} />
        {errors.department && <small className="field-error">{errors.department}</small>}
      </label>
      <label className="field">
        <span>Role</span>
        <input value={role} onChange={(event) => setRole(event.target.value)} />
        {errors.role && <small className="field-error">{errors.role}</small>}
      </label>
    </Modal>
  );
}

export function AdminEmptyState() {
  return <EmptyState title="All caught up" description="There are no items requiring your attention." icon={<Check size={24} />} />;
}
