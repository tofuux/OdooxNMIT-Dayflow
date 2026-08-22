import { useState } from "react";
import {
  Banknote,
  CalendarCheck,
  Check,
  ChevronRight,
  CircleDollarSign,
  Download,
  FileBarChart,
  Filter,
  Plus,
  Search,
  Send,
  Settings2,
  ShieldCheck,
  UserPlus,
  UsersRound,
} from "lucide-react";
import { ActivityList, DataTable, EmptyState, Metric, PageHeading, Panel, StatusBadge, TableMenu } from "../../components/dashboard/DashboardUI";
import { adminAttendance, employees, hrActivity, leaveRequests, payrollHistory } from "../../data/mockData";

export function AdminDashboard() {
  const maxPresent = Math.max(...adminAttendance.map((day) => day.present));

  return (
    <>
      <PageHeading title="Good morning, Aisha" description="Here's what's happening across your organization." action={<button className="primary-button"><UserPlus size={17} /> Add employee</button>} />
      <div className="metric-grid four">
        <Metric label="Total Employees" value="248" detail="+6 this month" icon={<UsersRound size={18} />} />
        <Metric label="Present Today" value="219" detail="88.3% attendance" icon={<CalendarCheck size={18} />} />
        <Metric label="On Leave" value="17" detail="6.8% of workforce" icon={<ShieldCheck size={18} />} />
        <Metric label="Pending Approvals" value="8" detail="Needs your attention" icon={<FileBarChart size={18} />} />
      </div>
      <div className="admin-dashboard-grid">
        <Panel title="Attendance Overview" subtitle="Workforce attendance · This week" action={<button className="text-button">View report <ChevronRight size={15} /></button>}>
          <div className="attendance-chart">
            <div className="chart-y"><span>250</span><span>125</span><span>0</span></div>
            <div className="chart-bars">
              {adminAttendance.map((day) => (
                <div className="bar-group" key={day.day}>
                  <div className="bar-track"><div className="bar-present" style={{ height: `${(day.present / maxPresent) * 100}%` }} /><div className="bar-leave" style={{ height: `${(day.leave / maxPresent) * 100}%` }} /></div>
                  <span>{day.day}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="chart-legend"><span><i className="present" />Present</span><span><i className="leave" />On leave</span><span><i className="absent" />Absent</span></div>
        </Panel>
        <Panel title="Recent HR Activity"><ActivityList items={hrActivity} /></Panel>
        <Panel title="Pending Leave Requests" subtitle="4 requests need review" className="admin-wide" action={<button className="text-button">View all <ChevronRight size={15} /></button>}>
          <LeaveTable />
        </Panel>
      </div>
    </>
  );
}

export function AdminEmployees() {
  const [query, setQuery] = useState("");
  const filtered = employees.filter((employee) => employee.name.toLowerCase().includes(query.toLowerCase()) || employee.department.toLowerCase().includes(query.toLowerCase()));
  return (
    <>
      <PageHeading title="Employees" description="Manage your organization's people and employment records." action={<button className="primary-button"><Plus size={17} /> Add employee</button>} />
      <div className="metric-grid three"><Metric label="Total workforce" value="248" detail="242 active employees" /><Metric label="New this month" value="6" detail="Across 4 departments" /><Metric label="Open onboarding" value="3" detail="2 starting next week" /></div>
      <Panel>
        <div className="table-toolbar">
          <div className="search-box"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search employees or departments" /></div>
          <button className="secondary-button"><Filter size={17} /> Filter</button>
        </div>
        <DataTable headers={["Employee", "ID", "Department", "Role", "Status", ""]}>
          {filtered.map((employee) => <tr key={employee.id}><td><div className="person-cell"><span>{employee.name.split(" ").map((part) => part[0]).join("")}</span><strong>{employee.name}</strong></div></td><td>{employee.id}</td><td>{employee.department}</td><td>{employee.role}</td><td><StatusBadge status={employee.status} /></td><td><TableMenu /></td></tr>)}
        </DataTable>
        {!filtered.length && <EmptyState title="No employees found" description="Try a different name or department." icon={<Search size={24} />} />}
      </Panel>
    </>
  );
}

export function AdminAttendance() {
  return (
    <>
      <PageHeading title="Attendance" description="Monitor attendance and resolve time-record exceptions." action={<button className="secondary-button"><Download size={17} /> Export report</button>} />
      <div className="metric-grid four"><Metric label="Present" value="219" detail="88.3% today" /><Metric label="Late arrivals" value="11" detail="4 need review" /><Metric label="Absent" value="12" detail="4.8% today" /><Metric label="On leave" value="17" detail="All approved" /></div>
      <Panel title="Today's attendance" subtitle="Saturday, August 22">
        <DataTable headers={["Employee", "Department", "Check in", "Check out", "Hours", "Status", ""]}>
          {employees.map((employee, index) => <tr key={employee.id}><td><strong>{employee.name}</strong></td><td>{employee.department}</td><td>{index === 2 ? "—" : `09:${12 + index} AM`}</td><td>—</td><td>{index === 2 ? "—" : `4h ${12 + index * 4}m`}</td><td><StatusBadge status={index === 2 ? "On Leave" : index === 4 ? "Late" : "Present"} /></td><td><TableMenu /></td></tr>)}
        </DataTable>
      </Panel>
    </>
  );
}

export function AdminLeave() {
  return (
    <>
      <PageHeading title="Leave Requests" description="Review requests and keep team coverage on track." />
      <div className="metric-grid three"><Metric label="Pending" value="8" detail="Oldest is 2 days" /><Metric label="Approved this month" value="31" detail="64 total leave days" /><Metric label="On leave today" value="17" detail="Across 8 departments" /></div>
      <Panel title="Needs review" subtitle="Requests are ordered by submission date"><LeaveTable expanded /></Panel>
    </>
  );
}

export function AdminPayroll() {
  return (
    <>
      <PageHeading title="Payroll" description="Prepare and monitor organization-wide payroll." action={<button className="primary-button"><Send size={17} /> Run payroll</button>} />
      <Panel className="payroll-admin-banner">
        <div><span>August payroll</span><h2>Review in progress</h2><p>248 employees · Scheduled for Aug 31</p></div>
        <div className="payroll-progress"><div><span>Payroll completion</span><strong>82%</strong></div><i><span /></i><small>12 employee records require review</small></div>
      </Panel>
      <div className="metric-grid three"><Metric label="Gross payroll" value="₹2.14Cr" detail="August 2026" icon={<CircleDollarSign size={18} />} /><Metric label="Deductions" value="₹18.7L" detail="Tax and benefits" icon={<Banknote size={18} />} /><Metric label="Net payable" value="₹1.95Cr" detail="Scheduled Aug 31" icon={<Check size={18} />} /></div>
      <Panel title="Recent payroll runs">
        <DataTable headers={["Pay period", "Employees", "Gross payroll", "Net payable", "Status", ""]}>
          {payrollHistory.map((item, index) => <tr key={item.month}><td><strong>{item.month}</strong></td><td>248</td><td>₹{2.08 - index * 0.03}Cr</td><td>₹{1.91 - index * 0.03}Cr</td><td><StatusBadge status="Completed" /></td><td><TableMenu /></td></tr>)}
        </DataTable>
      </Panel>
    </>
  );
}

export function AdminReports() {
  const reports = [
    { title: "Workforce overview", description: "Headcount, growth, and department trends", icon: UsersRound },
    { title: "Attendance summary", description: "Presence, absence, and work-hour patterns", icon: CalendarCheck },
    { title: "Payroll cost report", description: "Compensation and deduction analysis", icon: Banknote },
    { title: "Leave utilization", description: "Balances, requests, and team availability", icon: FileBarChart },
  ];
  return (
    <>
      <PageHeading title="Reports" description="Turn people operations data into clear decisions." action={<button className="secondary-button"><Settings2 size={17} /> Schedule reports</button>} />
      <div className="report-grid">
        {reports.map(({ title, description, icon: Icon }) => <Panel key={title} className="report-card"><div className="report-icon"><Icon size={21} /></div><h2>{title}</h2><p>{description}</p><button className="text-button">Open report <ChevronRight size={15} /></button></Panel>)}
      </div>
      <Panel title="Recently generated">
        <DataTable headers={["Report", "Period", "Generated by", "Created", ""]}>
          <tr><td><strong>July attendance summary</strong></td><td>Jul 01–31</td><td>Aisha Khan</td><td>Aug 03</td><td><button className="icon-button"><Download size={17} /></button></td></tr>
          <tr><td><strong>Q2 workforce overview</strong></td><td>Apr–Jun 2026</td><td>Aisha Khan</td><td>Jul 05</td><td><button className="icon-button"><Download size={17} /></button></td></tr>
        </DataTable>
      </Panel>
    </>
  );
}

export function AdminSettings() {
  return (
    <>
      <PageHeading title="Settings" description="Configure your organization and HR workspace." />
      <div className="settings-layout">
        <Panel title="Organization" subtitle="Core workspace information">
          <div className="org-brand"><div className="org-logo">D</div><div><strong>Dayflow Technologies Pvt. Ltd.</strong><p>248 employees · India</p></div><button className="secondary-button">Edit</button></div>
          <div className="settings-detail-row"><span>Workspace URL</span><strong>dayflow.dayflow.app</strong></div>
          <div className="settings-detail-row"><span>Default timezone</span><strong>Asia/Kolkata (IST)</strong></div>
          <div className="settings-detail-row"><span>Work week</span><strong>Monday–Friday</strong></div>
        </Panel>
        <Panel title="Access & permissions" subtitle="Manage administrative access">
          <div className="security-row"><div><strong>HR Administrators</strong><p>4 people have full HR access</p></div><button className="secondary-button">Manage</button></div>
          <div className="security-row"><div><strong>Payroll managers</strong><p>2 people can process payroll</p></div><button className="secondary-button">Manage</button></div>
          <div className="security-row"><div><strong>Audit log</strong><p>Review changes made across Dayflow</p></div><button className="secondary-button">View log</button></div>
        </Panel>
      </div>
    </>
  );
}

function LeaveTable({ expanded = false }: { expanded?: boolean }) {
  return (
    <DataTable headers={expanded ? ["Employee", "Type", "Dates", "Duration", "Status", "Action"] : ["Employee", "Type", "Dates", "Status", "Action"]}>
      {leaveRequests.map((request, index) => (
        <tr key={request.employee}>
          <td><div className="person-cell"><span>{request.initials}</span><strong>{request.employee}</strong></div></td>
          <td>{request.type}</td><td>{request.dates}</td>
          {expanded && <td>{index === 2 ? "4 days" : index === 0 ? "2 days" : "1 day"}</td>}
          <td><StatusBadge status={request.status} /></td>
          <td><button className="review-button">Review</button></td>
        </tr>
      ))}
    </DataTable>
  );
}

export function AdminEmptyState() {
  return <EmptyState title="All caught up" description="There are no items requiring your attention." icon={<Check size={24} />} />;
}
