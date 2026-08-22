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
import { adminAttendance, hrActivity, payrollHistory } from "../../data/mockData";
import { downloadText } from "../../lib/download";
import { useWorkspaceSession, type EmployeeRecord, type LeaveRecord } from "../../context/WorkspaceSessionContext";

export function AdminDashboard() {
  const navigate = useNavigate();
  const { leaveRequests, reviewLeave, periodLabel } = useWorkspaceSession();
  const [reviewing, setReviewing] = useState<LeaveRecord | null>(null);
  const maxPresent = Math.max(...adminAttendance.map((day) => day.present));
  const pending = leaveRequests.filter((request) => request.status === "Pending");

  return (
    <>
      <PageHeading title="Good morning, Aisha" description="Here's what's happening across your organization." action={<button className="primary-button" onClick={() => navigate("/admin/employees")}><UserPlus size={16} /> Add employee</button>} />
      <div className="metric-grid four">
        <Metric label="Total Employees" value="248" detail="+6 this month" icon={<UsersRound size={16} />} />
        <Metric label="Present Today" value="219" detail="88.3% attendance" icon={<CalendarCheck size={16} />} />
        <Metric label="On Leave" value="17" detail="6.8% of workforce" icon={<ShieldCheck size={16} />} />
        <Metric label="Pending Approvals" value={String(pending.length)} detail="Needs your attention" icon={<FileBarChart size={16} />} />
      </div>
      <div className="admin-dashboard-grid">
        <Panel title="Attendance Overview" subtitle={`Workforce attendance · ${periodLabel}`} action={<button className="text-button" onClick={() => navigate("/admin/reports")}>View report <ChevronRight size={14} /></button>}>
          <div className="attendance-chart">
            <div className="chart-y"><span>250</span><span>125</span><span>0</span></div>
            <div className="chart-plot">
              <div className="chart-bars">
                {adminAttendance.map((day) => (
                  <div className="bar-group" key={day.day}>
                    <div className="bar-track"><div className="bar-present" style={{ height: `${(day.present / maxPresent) * 100}%` }} /><div className="bar-leave" style={{ height: `${(day.leave / maxPresent) * 100}%` }} /></div>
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
            items={hrActivity}
            onSelect={(item) => {
              if (item.title.includes("Leave")) navigate("/admin/leave");
              else if (item.title.includes("Salary")) navigate("/admin/payroll");
              else if (item.title.includes("Attendance")) navigate("/admin/attendance");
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
  const { employees, addEmployee, notify } = useWorkspaceSession();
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
        <Metric label="Total workforce" value="248" detail={`${employees.filter((employee) => employee.status === "Active").length} active in this directory`} icon={<UsersRound size={16} />} />
        <Metric label="New this month" value="6" detail="Across 4 departments" icon={<UserPlus size={16} />} />
        <Metric label="Open onboarding" value="3" detail="2 starting next week" icon={<UserCheck size={16} />} />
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
      <AddEmployeeModal open={adding} onClose={() => setAdding(false)} onAdd={(employee) => { addEmployee(employee); setAdding(false); }} />
      <EmployeeDetailModal employee={viewing} onClose={() => setViewing(null)} />
    </div>
  );
}

export function AdminAttendance() {
  const { employees, periodLabel, notify } = useWorkspaceSession();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [viewing, setViewing] = useState<EmployeeRecord | null>(null);

  const rows = employees.map((employee, index) => ({
    employee,
    checkIn: index === 2 ? "—" : `09:${12 + index} AM`,
    hours: index === 2 ? "—" : `4h ${12 + index * 4}m`,
    status: index === 2 ? "On Leave" : index === 4 ? "Late" : "Present",
  })).filter((row) => {
    const haystack = `${row.employee.name} ${row.employee.department} ${row.status}`.toLowerCase();
    return haystack.includes(query.trim().toLowerCase()) && (status === "all" || row.status === status);
  });

  const exportReport = () => {
    const lines = ["Employee,Department,Check in,Hours,Status", ...rows.map((row) => `${row.employee.name},${row.employee.department},${row.checkIn},${row.hours},${row.status}`)];
    downloadText(`attendance-${periodLabel.replace(" ", "-").toLowerCase()}.csv`, lines.join("\n"));
    notify("Attendance report downloaded.");
  };

  return (
    <>
      <PageHeading title="Attendance" description="Monitor attendance and resolve time-record exceptions." action={<button className="secondary-button" onClick={exportReport}><Download size={17} /> Export report</button>} />
      <div className="metric-grid four"><Metric label="Present" value="219" detail="88.3% today" /><Metric label="Late arrivals" value="11" detail="4 need review" /><Metric label="Absent" value="12" detail="4.8% today" /><Metric label="On leave" value="17" detail="All approved" /></div>
      <Panel title="Today's attendance" subtitle={periodLabel}>
        <div className="directory-toolbar" style={{ padding: "0 0 16px" }}>
          <div className="search-box">
            <Search size={15} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search employees..." />
          </div>
          <select className="inline-select" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="all">All statuses</option>
            <option value="Present">Present</option>
            <option value="Late">Late</option>
            <option value="On Leave">On Leave</option>
          </select>
        </div>
        <DataTable headers={["Employee", "Department", "Check in", "Check out", "Hours", "Status", ""]}>
          {rows.map((row) => (
            <tr key={row.employee.id}>
              <td><strong>{row.employee.name}</strong></td>
              <td>{row.employee.department}</td>
              <td>{row.checkIn}</td>
              <td>—</td>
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
  const { leaveRequests, reviewLeave } = useWorkspaceSession();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [reviewing, setReviewing] = useState<LeaveRecord | null>(null);
  const filtered = leaveRequests.filter((request) => {
    const haystack = `${request.employee} ${request.type} ${request.status}`.toLowerCase();
    return haystack.includes(query.trim().toLowerCase()) && (status === "all" || request.status === status);
  });

  return (
    <>
      <PageHeading title="Leave Requests" description="Review requests and keep team coverage on track." />
      <div className="metric-grid three">
        <Metric label="Pending" value={String(leaveRequests.filter((request) => request.status === "Pending").length)} detail="Oldest is 2 days" />
        <Metric label="Approved this month" value="31" detail="64 total leave days" />
        <Metric label="On leave today" value="17" detail="Across 8 departments" />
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
  const { periodLabel, notify } = useWorkspaceSession();
  const [runOpen, setRunOpen] = useState(false);

  return (
    <>
      <PageHeading title="Payroll" description="Prepare and monitor organization-wide payroll." action={<button className="primary-button" onClick={() => setRunOpen(true)}><Send size={17} /> Run payroll</button>} />
      <Panel className="payroll-admin-banner">
        <div><span>{periodLabel.split(" ")[0]} payroll</span><h2>Review in progress</h2><p>248 employees · Scheduled for Aug 31</p></div>
        <div className="payroll-progress"><div><span>Payroll completion</span><strong>82%</strong></div><i><span /></i><small>12 employee records require review</small></div>
      </Panel>
      <div className="metric-grid three"><Metric label="Gross payroll" value="₹2.14Cr" detail={periodLabel} icon={<CircleDollarSign size={18} />} /><Metric label="Deductions" value="₹18.7L" detail="Tax and benefits" icon={<Banknote size={18} />} /><Metric label="Net payable" value="₹1.95Cr" detail="Scheduled Aug 31" icon={<Check size={18} />} /></div>
      <Panel title="Recent payroll runs">
        <DataTable headers={["Pay period", "Employees", "Gross payroll", "Net payable", "Status", ""]}>
          {payrollHistory.map((item, index) => (
            <tr key={item.month}>
              <td><strong>{item.month}</strong></td>
              <td>248</td>
              <td>₹{2.08 - index * 0.03}Cr</td>
              <td>₹{1.91 - index * 0.03}Cr</td>
              <td><StatusBadge status="Completed" /></td>
              <td>
                <TableMenu items={[{
                  label: "Download summary",
                  onSelect: () => {
                    downloadText(`${item.month.replace(" ", "-").toLowerCase()}-payroll.txt`, `${item.month}\nEmployees: 248\nGross: ₹${(2.08 - index * 0.03).toFixed(2)}Cr\nNet: ₹${(1.91 - index * 0.03).toFixed(2)}Cr`);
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
        description="This preview uses current workspace figures. Processing is not connected in this session."
        onClose={() => setRunOpen(false)}
        footer={
          <>
            <button type="button" className="secondary-button" onClick={() => setRunOpen(false)}>Cancel</button>
            <button type="button" className="primary-button" onClick={() => { setRunOpen(false); notify("Payroll processing is not connected in this workspace preview."); }}>Continue</button>
          </>
        }
      >
        <div className="detail-list">
          <p><span>Period</span><strong>{periodLabel}</strong></p>
          <p><span>Employees</span><strong>248</strong></p>
          <p><span>Net payable</span><strong>₹1.95Cr</strong></p>
        </div>
      </Modal>
    </>
  );
}

export function AdminReports() {
  const { periodLabel, notify } = useWorkspaceSession();
  const [openReport, setOpenReport] = useState<string | null>(null);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const reports = [
    { title: "Workforce overview", description: "Headcount, growth, and department trends", icon: UsersRound, body: "248 employees across Product Design, Engineering, Sales, Operations, and Finance." },
    { title: "Attendance summary", description: "Presence, absence, and work-hour patterns", icon: CalendarCheck, body: "219 present today · 88.3% attendance · 17 on leave." },
    { title: "Payroll cost report", description: "Compensation and deduction analysis", icon: Banknote, body: "Gross payroll ₹2.14Cr · Deductions ₹18.7L · Net payable ₹1.95Cr." },
    { title: "Leave utilization", description: "Balances, requests, and team availability", icon: FileBarChart, body: "8 pending requests · 31 approved this month · 64 leave days used." },
  ];

  return (
    <>
      <PageHeading title="Reports" description="Turn people operations data into clear decisions." action={<button className="secondary-button" onClick={() => setScheduleOpen(true)}><Settings2 size={17} /> Schedule reports</button>} />
      <div className="report-grid">
        {reports.map(({ title, description, icon: Icon }) => (
          <Panel key={title} className="report-card">
            <div className="report-icon"><Icon size={21} /></div>
            <h2>{title}</h2>
            <p>{description}</p>
            <button className="text-button" onClick={() => setOpenReport(title)}>Open report <ChevronRight size={15} /></button>
          </Panel>
        ))}
      </div>
      <Panel title="Recently generated">
        <DataTable headers={["Report", "Period", "Generated by", "Created", ""]}>
          <tr>
            <td><strong>July attendance summary</strong></td><td>Jul 01–31</td><td>Aisha Khan</td><td>Aug 03</td>
            <td><button className="icon-button" aria-label="Download July attendance summary" onClick={() => { downloadText("july-attendance-summary.txt", "July attendance summary\nPeriod: Jul 01–31\nGenerated by Aisha Khan"); notify("Report downloaded."); }}><Download size={17} /></button></td>
          </tr>
          <tr>
            <td><strong>Q2 workforce overview</strong></td><td>Apr–Jun 2026</td><td>Aisha Khan</td><td>Jul 05</td>
            <td><button className="icon-button" aria-label="Download Q2 workforce overview" onClick={() => { downloadText("q2-workforce-overview.txt", "Q2 workforce overview\nPeriod: Apr–Jun 2026\nGenerated by Aisha Khan"); notify("Report downloaded."); }}><Download size={17} /></button></td>
          </tr>
        </DataTable>
      </Panel>
      <Modal
        open={Boolean(openReport)}
        title={openReport ?? "Report"}
        description={`${periodLabel} · Generated from current workspace data`}
        onClose={() => setOpenReport(null)}
        footer={<button type="button" className="secondary-button" onClick={() => setOpenReport(null)}>Close</button>}
      >
        <p className="modal-copy">{reports.find((report) => report.title === openReport)?.body}</p>
      </Modal>
      <Modal
        open={scheduleOpen}
        title="Schedule reports"
        description="Choose a cadence for this workspace preview. Delivery is not connected."
        onClose={() => setScheduleOpen(false)}
        footer={
          <>
            <button type="button" className="secondary-button" onClick={() => setScheduleOpen(false)}>Cancel</button>
            <button type="button" className="primary-button" onClick={() => { setScheduleOpen(false); notify("Report schedule saved for this session only."); }}>Save schedule</button>
          </>
        }
      >
        <label className="field">
          <span>Frequency</span>
          <select defaultValue="Monthly">
            <option>Weekly</option>
            <option>Monthly</option>
            <option>Quarterly</option>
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
  onReview: (employee: string, status: "Approved" | "Declined") => void;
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
          <button type="button" className="secondary-button" onClick={() => { if (request) onReview(request.employee, "Declined"); onClose(); }}>Decline</button>
          <button type="button" className="primary-button" onClick={() => { if (request) onReview(request.employee, "Approved"); onClose(); }}>Approve</button>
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
          <small className="session-note">Approvals update this workspace session only.</small>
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
  onAdd: (employee: { name: string; department: string; role: string }) => void;
}) {
  const [name, setName] = useState("");
  const [department, setDepartment] = useState("");
  const [role, setRole] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = () => {
    const nextErrors: Record<string, string> = {};
    if (!name.trim()) nextErrors.name = "Enter a name.";
    if (!department.trim()) nextErrors.department = "Enter a department.";
    if (!role.trim()) nextErrors.role = "Enter a role.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    onAdd({ name: name.trim(), department: department.trim(), role: role.trim() });
    setName("");
    setDepartment("");
    setRole("");
    setErrors({});
  };

  return (
    <Modal
      open={open}
      title="Add employee"
      description="Added people stay in this workspace session and are not saved to a database."
      onClose={onClose}
      footer={
        <>
          <button type="button" className="secondary-button" onClick={onClose}>Cancel</button>
          <button type="button" className="primary-button" onClick={submit}>Add to directory</button>
        </>
      }
    >
      <label className="field">
        <span>Full name</span>
        <input value={name} onChange={(event) => setName(event.target.value)} />
        {errors.name && <small className="field-error">{errors.name}</small>}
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
