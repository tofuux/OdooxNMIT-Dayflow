import { useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  CalendarPlus,
  Check,
  Clock3,
  Download,
  FileText,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  UserRound,
  WalletCards,
} from "lucide-react";
import { ActivityList, DataTable, EmptyState, Metric, PageHeading, Panel, StatusBadge } from "../../components/dashboard/DashboardUI";
import { employeeActivity, employeeIdentity, payrollHistory, weekAttendance } from "../../data/mockData";

export function EmployeeDashboard() {
  const [checkedIn, setCheckedIn] = useState(false);

  return (
    <>
      <PageHeading title="Good morning, Rahil" description="Here's your workday at a glance." />
      <div className="employee-dashboard-grid">
        <Panel className="attendance-hero">
          <div className="attendance-title"><span className="live-dot" /> Today's Attendance <StatusBadge status="Present" /></div>
          <div className="attendance-time">{checkedIn ? "09:14" : "--:--"}<small>AM</small></div>
          <p>{checkedIn ? "Checked in from Bengaluru Office" : "You haven't checked in yet"}</p>
          <div className="attendance-stats">
            <div><span>Check-in</span><strong>{checkedIn ? "09:14 AM" : "—"}</strong></div>
            <div><span>Check-out</span><strong>—</strong></div>
            <div><span>Hours worked</span><strong>{checkedIn ? "4h 21m" : "0h 00m"}</strong></div>
          </div>
          <button className="primary-button" onClick={() => setCheckedIn(true)} disabled={checkedIn}>
            <Clock3 size={18} /> {checkedIn ? "Checked In" : "Check In"}
          </button>
        </Panel>
        <Panel title="Leave Balance" action={<button className="text-button">Request leave <ArrowRight size={15} /></button>}>
          <div className="leave-balance-list">
            <div><span><i className="leave-dot paid" />Paid Leave</span><strong>12 <small>days</small></strong></div>
            <div><span><i className="leave-dot sick" />Sick Leave</span><strong>6 <small>days</small></strong></div>
            <div><span><i className="leave-dot unpaid" />Unpaid Leave</span><strong>0 <small>days</small></strong></div>
          </div>
        </Panel>
        <Panel title="This Week" subtitle="August 18–22" className="week-panel">
          <div className="week-overview">
            {weekAttendance.map((item) => (
              <div key={item.day} className="week-day">
                <span>{item.day}</span><strong>{item.date}</strong>
                <i className={`day-status ${item.status.toLowerCase().replace("-", "")}`} />
                <small>{item.hours}</small>
              </div>
            ))}
          </div>
          <div className="week-legend"><span><i className="present" />Present</span><span><i className="absent" />Absent</span><span><i className="halfday" />Half-day</span><span><i className="leave" />Leave</span></div>
        </Panel>
        <Panel title="Recent Activity"><ActivityList items={employeeActivity} /></Panel>
      </div>
    </>
  );
}

export function EmployeeProfile() {
  return (
    <>
      <PageHeading title="My Profile" description="Manage your personal and employment information." action={<button className="secondary-button">Edit profile</button>} />
      <div className="profile-grid">
        <Panel className="profile-card">
          <div className="profile-avatar">RM</div>
          <h2>{employeeIdentity.name}</h2><p>Senior Product Designer</p>
          <StatusBadge status="Active" />
          <div className="profile-contact">
            <span><Mail size={17} />{employeeIdentity.email}</span>
            <span><Phone size={17} />+91 98765 43210</span>
            <span><MapPin size={17} />Bengaluru, India</span>
          </div>
        </Panel>
        <Panel title="Employment details" className="profile-details">
          <div className="details-grid">
            <Detail label="Employee ID" value={employeeIdentity.id} />
            <Detail label="Department" value={employeeIdentity.department} />
            <Detail label="Manager" value={employeeIdentity.manager} />
            <Detail label="Joining date" value={employeeIdentity.joined} />
            <Detail label="Employment type" value="Full-time" />
            <Detail label="Work location" value="Bengaluru Office" />
          </div>
        </Panel>
        <Panel title="Documents" subtitle="Your verified employment documents" className="profile-details">
          <div className="document-list">
            {["Employment agreement", "Identity verification", "Tax declaration"].map((name) => <div key={name}><FileText size={19} /><span><strong>{name}</strong><small>Verified</small></span><BadgeCheck size={18} /></div>)}
          </div>
        </Panel>
      </div>
    </>
  );
}

export function EmployeeAttendance() {
  return (
    <>
      <PageHeading title="Attendance" description="Review your work hours and attendance history." action={<button className="primary-button"><Clock3 size={17} /> Check In</button>} />
      <div className="metric-grid three"><Metric label="Days present" value="18" detail="of 20 working days" icon={<Check size={18} />} /><Metric label="Average hours" value="8h 04m" detail="+12m from last month" icon={<Clock3 size={18} />} /><Metric label="Attendance rate" value="95%" detail="Excellent standing" icon={<BadgeCheck size={18} />} /></div>
      <Panel title="August attendance" subtitle="Your daily attendance record">
        <DataTable headers={["Date", "Status", "Check in", "Check out", "Hours"]}>
          {weekAttendance.map((item) => <tr key={item.date}><td>Aug {item.date}, 2026</td><td><StatusBadge status={item.status} /></td><td>09:{item.date} AM</td><td>{item.day === "Fri" ? "—" : "06:02 PM"}</td><td><strong>{item.hours}</strong></td></tr>)}
        </DataTable>
      </Panel>
    </>
  );
}

export function EmployeeLeave() {
  return (
    <>
      <PageHeading title="Leave & Time Off" description="Plan time away and track your requests." action={<button className="primary-button"><CalendarPlus size={17} /> New request</button>} />
      <div className="metric-grid three"><Metric label="Paid leave" value="12 days" detail="8 days used this year" /><Metric label="Sick leave" value="6 days" detail="2 days used this year" /><Metric label="Unpaid leave" value="0 days" detail="No allowance limit" /></div>
      <Panel title="Leave requests" subtitle="Recent and upcoming requests">
        <DataTable headers={["Leave type", "Dates", "Duration", "Submitted", "Status"]}>
          <tr><td>Paid Leave</td><td>Aug 25–26, 2026</td><td>2 days</td><td>Aug 18</td><td><StatusBadge status="Approved" /></td></tr>
          <tr><td>Sick Leave</td><td>Jul 14, 2026</td><td>1 day</td><td>Jul 14</td><td><StatusBadge status="Approved" /></td></tr>
          <tr><td>Paid Leave</td><td>Sep 18–22, 2026</td><td>3 days</td><td>Aug 21</td><td><StatusBadge status="Pending" /></td></tr>
        </DataTable>
      </Panel>
    </>
  );
}

export function EmployeePayroll() {
  return (
    <>
      <PageHeading title="Payroll" description="View compensation, deductions, and payslips." action={<button className="secondary-button"><Download size={17} /> Tax statement</button>} />
      <Panel className="payroll-hero">
        <div><span>Next payday</span><h2>August 31, 2026</h2><p>Payroll is being processed</p></div>
        <div className="payroll-net"><span>Last net pay</span><strong>₹88,080</strong><small>July 2026</small></div>
      </Panel>
      <div className="metric-grid three"><Metric label="Annual CTC" value="₹12.6L" detail="Effective Apr 2026" icon={<WalletCards size={18} />} /><Metric label="Monthly gross" value="₹96,500" detail="Before deductions" icon={<Banknote size={18} />} /><Metric label="Total deductions" value="₹8,420" detail="Tax and benefits" icon={<ShieldCheck size={18} />} /></div>
      <Panel title="Payslip history">
        <DataTable headers={["Pay period", "Gross pay", "Deductions", "Net pay", "Status", ""]}>
          {payrollHistory.map((item) => <tr key={item.month}><td><strong>{item.month}</strong></td><td>{item.gross}</td><td>{item.deductions}</td><td><strong>{item.net}</strong></td><td><StatusBadge status={item.status} /></td><td><button className="icon-button" aria-label={`Download ${item.month} payslip`}><Download size={17} /></button></td></tr>)}
        </DataTable>
      </Panel>
    </>
  );
}

export function EmployeeSettings() {
  return (
    <>
      <PageHeading title="Settings" description="Personalize your Dayflow experience." />
      <div className="settings-layout">
        <Panel title="Notifications" subtitle="Choose what you want to hear about">
          <SettingToggle title="Leave request updates" detail="Status changes and manager comments" checked />
          <SettingToggle title="Payroll notifications" detail="Payslip and compensation updates" checked />
          <SettingToggle title="Attendance reminders" detail="Check-in and check-out reminders" checked />
          <SettingToggle title="Company announcements" detail="Organization-wide news and updates" />
        </Panel>
        <Panel title="Security" subtitle="Keep your workspace secure">
          <div className="security-row"><div><strong>Password</strong><p>Last updated 3 months ago</p></div><button className="secondary-button">Change password</button></div>
          <div className="security-row"><div><strong>Two-step verification</strong><p>Add another layer of account protection</p></div><button className="secondary-button">Set up</button></div>
        </Panel>
      </div>
    </>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return <div><span>{label}</span><strong>{value}</strong></div>;
}

function SettingToggle({ title, detail, checked = false }: { title: string; detail: string; checked?: boolean }) {
  return <div className="setting-row"><div><strong>{title}</strong><p>{detail}</p></div><button className={`toggle ${checked ? "on" : ""}`} aria-label={`Toggle ${title}`}><span /></button></div>;
}

export function EmployeePlaceholder() {
  return <EmptyState title="Nothing here yet" description="New items will appear here as your workday unfolds." icon={<UserRound size={24} />} />;
}
