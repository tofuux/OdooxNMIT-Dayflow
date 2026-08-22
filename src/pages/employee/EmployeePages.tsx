import { useState } from "react";
import {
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
import { DataTable, EmptyState, Metric, PageHeading, Panel, StatusBadge } from "../../components/dashboard/DashboardUI";
import { Modal } from "../../components/ui/Modal";
import { employeeIdentity, payrollHistory, weekAttendance } from "../../data/mockData";
import { downloadText } from "../../lib/download";
import { useWorkspaceSession } from "../../context/WorkspaceSessionContext";

export { EmployeeDashboard } from "./EmployeeDashboard";

export function EmployeeProfile() {
  const { profile, updateProfile } = useWorkspaceSession();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(profile);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const openEdit = () => {
    setDraft(profile);
    setErrors({});
    setEditing(true);
  };

  const save = () => {
    const nextErrors: Record<string, string> = {};
    if (!draft.email.includes("@")) nextErrors.email = "Enter a valid email.";
    if (!draft.phone.trim()) nextErrors.phone = "Enter a phone number.";
    if (!draft.location.trim()) nextErrors.location = "Enter a location.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    updateProfile(draft);
    setEditing(false);
  };

  return (
    <>
      <PageHeading title="My Profile" description="Manage your personal and employment information." action={<button className="secondary-button" onClick={openEdit}>Edit profile</button>} />
      <div className="profile-grid">
        <Panel className="profile-card">
          <div className="profile-avatar">RM</div>
          <h2>{employeeIdentity.name}</h2><p>Senior Product Designer</p>
          <StatusBadge status="Active" />
          <div className="profile-contact">
            <span><Mail size={17} />{profile.email}</span>
            <span><Phone size={17} />{profile.phone}</span>
            <span><MapPin size={17} />{profile.location}</span>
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
      <Modal
        open={editing}
        title="Edit profile"
        description="Changes stay in this workspace session and are not saved to a database."
        onClose={() => setEditing(false)}
        footer={
          <>
            <button type="button" className="secondary-button" onClick={() => setEditing(false)}>Cancel</button>
            <button type="button" className="primary-button" onClick={save}>Save changes</button>
          </>
        }
      >
        <label className="field">
          <span>Email</span>
          <input value={draft.email} onChange={(event) => setDraft({ ...draft, email: event.target.value })} />
          {errors.email && <small className="field-error">{errors.email}</small>}
        </label>
        <label className="field">
          <span>Phone</span>
          <input value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} />
          {errors.phone && <small className="field-error">{errors.phone}</small>}
        </label>
        <label className="field">
          <span>Location</span>
          <input value={draft.location} onChange={(event) => setDraft({ ...draft, location: event.target.value })} />
          {errors.location && <small className="field-error">{errors.location}</small>}
        </label>
      </Modal>
    </>
  );
}

export function EmployeeAttendance() {
  const { checkedIn, checkedOut, checkIn, checkOut, periodLabel } = useWorkspaceSession();
  const month = periodLabel.split(" ")[0].slice(0, 3);

  return (
    <>
      <PageHeading
        title="Attendance"
        description="Review your work hours and attendance history."
        action={
          !checkedIn
            ? <button className="primary-button" onClick={checkIn}><Clock3 size={17} /> Check In</button>
            : <button className="primary-button" onClick={checkOut} disabled={checkedOut}><Clock3 size={17} /> {checkedOut ? "Checked Out" : "Check Out"}</button>
        }
      />
      <div className="metric-grid three"><Metric label="Days present" value="18" detail="of 20 working days" icon={<Check size={18} />} /><Metric label="Average hours" value="8h 04m" detail="+12m from last month" icon={<Clock3 size={18} />} /><Metric label="Attendance rate" value="95%" detail="Excellent standing" icon={<BadgeCheck size={18} />} /></div>
      <Panel title={`${periodLabel.split(" ")[0]} attendance`} subtitle="Your daily attendance record">
        <DataTable headers={["Date", "Status", "Check in", "Check out", "Hours"]}>
          {weekAttendance.map((item) => <tr key={item.date}><td>{month} {item.date}, 2026</td><td><StatusBadge status={item.status} /></td><td>09:{item.date} AM</td><td>{item.day === "Fri" ? "—" : "06:02 PM"}</td><td><strong>{item.hours}</strong></td></tr>)}
        </DataTable>
      </Panel>
    </>
  );
}

export function EmployeeLeave() {
  const { leaveRequests, addLeaveRequest } = useWorkspaceSession();
  const [open, setOpen] = useState(false);
  const [type, setType] = useState("Paid Leave");
  const [dates, setDates] = useState("");
  const [duration, setDuration] = useState("1 day");
  const [error, setError] = useState("");
  const mine = [
    { employee: employeeIdentity.name, initials: employeeIdentity.initials, type: "Sick Leave", dates: "Jul 14, 2026", duration: "1 day", status: "Approved" },
    { employee: employeeIdentity.name, initials: employeeIdentity.initials, type: "Paid Leave", dates: "Sep 18–22, 2026", duration: "3 days", status: "Pending" },
    ...leaveRequests.filter((request) => request.employee === employeeIdentity.name),
  ];

  const submit = () => {
    if (!dates.trim()) {
      setError("Enter the leave dates.");
      return;
    }
    addLeaveRequest({ type, dates: dates.trim(), duration });
    setDates("");
    setError("");
    setOpen(false);
  };

  return (
    <>
      <PageHeading title="Leave & Time Off" description="Plan time away and track your requests." action={<button className="primary-button" onClick={() => setOpen(true)}><CalendarPlus size={17} /> New request</button>} />
      <div className="metric-grid three"><Metric label="Paid leave" value="12 days" detail="8 days used this year" /><Metric label="Sick leave" value="6 days" detail="2 days used this year" /><Metric label="Unpaid leave" value="0 days" detail="No allowance limit" /></div>
      <Panel title="Leave requests" subtitle="Recent and upcoming requests">
        <DataTable headers={["Leave type", "Dates", "Duration", "Status"]}>
          {mine.map((request) => (
            <tr key={`${request.type}-${request.dates}`}>
              <td>{request.type}</td>
              <td>{request.dates}</td>
              <td>{request.duration}</td>
              <td><StatusBadge status={request.status} /></td>
            </tr>
          ))}
        </DataTable>
      </Panel>
      <Modal
        open={open}
        title="New leave request"
        description="This request stays in your current workspace session."
        onClose={() => setOpen(false)}
        footer={
          <>
            <button type="button" className="secondary-button" onClick={() => setOpen(false)}>Cancel</button>
            <button type="button" className="primary-button" onClick={submit}>Submit request</button>
          </>
        }
      >
        <label className="field">
          <span>Leave type</span>
          <select value={type} onChange={(event) => setType(event.target.value)}>
            <option>Paid Leave</option>
            <option>Sick Leave</option>
            <option>Unpaid Leave</option>
          </select>
        </label>
        <label className="field">
          <span>Dates</span>
          <input value={dates} onChange={(event) => setDates(event.target.value)} placeholder="Sep 18–22" />
          {error && <small className="field-error">{error}</small>}
        </label>
        <label className="field">
          <span>Duration</span>
          <select value={duration} onChange={(event) => setDuration(event.target.value)}>
            <option>1 day</option>
            <option>2 days</option>
            <option>3 days</option>
            <option>4 days</option>
          </select>
        </label>
      </Modal>
    </>
  );
}

export function EmployeePayroll() {
  const { notify } = useWorkspaceSession();

  const downloadPayslip = (month: string, gross: string, deductions: string, net: string) => {
    downloadText(`${month.replace(" ", "-").toLowerCase()}-payslip.txt`, `${month}\nGross: ${gross}\nDeductions: ${deductions}\nNet: ${net}`);
    notify(`${month} payslip downloaded.`);
  };

  return (
    <>
      <PageHeading title="Payroll" description="View compensation, deductions, and payslips." action={<button className="secondary-button" onClick={() => downloadPayslip("Tax statement 2026", "₹12.6L", "—", "—")}><Download size={17} /> Tax statement</button>} />
      <Panel className="payroll-hero">
        <div><span>Next payday</span><h2>August 31, 2026</h2><p>Payroll is being processed</p></div>
        <div className="payroll-net"><span>Last net pay</span><strong>₹88,080</strong><small>July 2026</small></div>
      </Panel>
      <div className="metric-grid three"><Metric label="Annual CTC" value="₹12.6L" detail="Effective Apr 2026" icon={<WalletCards size={18} />} /><Metric label="Monthly gross" value="₹96,500" detail="Before deductions" icon={<Banknote size={18} />} /><Metric label="Total deductions" value="₹8,420" detail="Tax and benefits" icon={<ShieldCheck size={18} />} /></div>
      <Panel title="Payslip history">
        <DataTable headers={["Pay period", "Gross pay", "Deductions", "Net pay", "Status", ""]}>
          {payrollHistory.map((item) => (
            <tr key={item.month}>
              <td><strong>{item.month}</strong></td>
              <td>{item.gross}</td>
              <td>{item.deductions}</td>
              <td><strong>{item.net}</strong></td>
              <td><StatusBadge status={item.status} /></td>
              <td><button className="icon-button" aria-label={`Download ${item.month} payslip`} onClick={() => downloadPayslip(item.month, item.gross, item.deductions, item.net)}><Download size={17} /></button></td>
            </tr>
          ))}
        </DataTable>
      </Panel>
    </>
  );
}

export function EmployeeSettings() {
  const { notifications, toggleNotification, notify } = useWorkspaceSession();
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [twoFactorOpen, setTwoFactorOpen] = useState(false);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [error, setError] = useState("");

  const submitPassword = () => {
    if (current.length < 4 || next.length < 8) {
      setError("Enter your current password and a new password with at least 8 characters.");
      return;
    }
    setError("");
    setPasswordOpen(false);
    setCurrent("");
    setNext("");
    notify("Password changes require account services and were not saved.");
  };

  return (
    <>
      <PageHeading title="Settings" description="Personalize your Dayflow experience." />
      <div className="settings-layout">
        <Panel title="Notifications" subtitle="Choose what you want to hear about">
          {Object.entries(notifications).map(([title, checked]) => (
            <SettingToggle key={title} title={title} detail={title === "Leave request updates" ? "Status changes and manager comments" : title === "Payroll notifications" ? "Payslip and compensation updates" : title === "Attendance reminders" ? "Check-in and check-out reminders" : "Organization-wide news and updates"} checked={checked} onToggle={() => toggleNotification(title)} />
          ))}
        </Panel>
        <Panel title="Security" subtitle="Keep your workspace secure">
          <div className="security-row"><div><strong>Password</strong><p>Last updated 3 months ago</p></div><button className="secondary-button" onClick={() => setPasswordOpen(true)}>Change password</button></div>
          <div className="security-row"><div><strong>Two-step verification</strong><p>Add another layer of account protection</p></div><button className="secondary-button" onClick={() => setTwoFactorOpen(true)}>Set up</button></div>
        </Panel>
      </div>
      <Modal
        open={passwordOpen}
        title="Change password"
        description="Password updates are not persisted in this workspace preview."
        onClose={() => setPasswordOpen(false)}
        footer={
          <>
            <button type="button" className="secondary-button" onClick={() => setPasswordOpen(false)}>Cancel</button>
            <button type="button" className="primary-button" onClick={submitPassword}>Update password</button>
          </>
        }
      >
        <label className="field">
          <span>Current password</span>
          <input type="password" value={current} onChange={(event) => setCurrent(event.target.value)} />
        </label>
        <label className="field">
          <span>New password</span>
          <input type="password" value={next} onChange={(event) => setNext(event.target.value)} />
          {error && <small className="field-error">{error}</small>}
        </label>
      </Modal>
      <Modal
        open={twoFactorOpen}
        title="Two-step verification"
        description="Account security setup is not connected in this preview."
        onClose={() => setTwoFactorOpen(false)}
        footer={<button type="button" className="secondary-button" onClick={() => setTwoFactorOpen(false)}>Close</button>}
      >
        <p className="modal-copy">Use your organization account settings when this workspace is connected to authentication services.</p>
      </Modal>
    </>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return <div><span>{label}</span><strong>{value}</strong></div>;
}

function SettingToggle({ title, detail, checked, onToggle }: { title: string; detail: string; checked: boolean; onToggle: () => void }) {
  return <div className="setting-row"><div><strong>{title}</strong><p>{detail}</p></div><button className={`toggle ${checked ? "on" : ""}`} aria-pressed={checked} aria-label={`Toggle ${title}`} onClick={onToggle}><span /></button></div>;
}

export function EmployeePlaceholder() {
  return <EmptyState title="Nothing here yet" description="New items will appear here as your workday unfolds." icon={<UserRound size={24} />} />;
}
