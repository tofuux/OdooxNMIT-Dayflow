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
import { downloadText } from "../../lib/download";
import { useWorkspaceSession } from "../../context/WorkspaceSessionContext";

export { EmployeeDashboard } from "./EmployeeDashboard";

export function EmployeeProfile() {
  const { employeeDocument, loading, profile, updateProfile } = useWorkspaceSession();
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

  if (loading) return <main className="app-loading">Loading your profile…</main>;
  if (!employeeDocument) return <EmptyState title="Profile unavailable" description="Employee profile data could not be loaded." icon={<UserRound size={24} />} />;

  const employeeProfile = employeeDocument.profile;

  return (
    <>
      <PageHeading title="My Profile" description="Manage your personal and employment information." action={<button className="secondary-button" onClick={openEdit}>Edit profile</button>} />
      <div className="profile-grid">
        <Panel className="profile-card">
          <div className="profile-avatar">{employeeProfile.initials}</div>
          <h2>{employeeProfile.name}</h2><p>{employeeProfile.employment.role}</p>
          <StatusBadge status={employeeProfile.employment.status} />
          <div className="profile-contact">
            <span><Mail size={17} />{employeeProfile.email}</span>
            <span><Phone size={17} />{employeeProfile.phone}</span>
            <span><MapPin size={17} />{employeeProfile.location}</span>
          </div>
        </Panel>
        <Panel title="Employment details" className="profile-details">
          <div className="details-grid">
            <Detail label="Employee ID" value={employeeProfile.employment.employeeId} />
            <Detail label="Department" value={employeeProfile.employment.department} />
            <Detail label="Manager" value={employeeProfile.employment.manager} />
            <Detail label="Joining date" value={employeeProfile.employment.joined} />
            <Detail label="Employment type" value={employeeProfile.employment.employmentType} />
            <Detail label="Work location" value={employeeProfile.employment.workLocation} />
            <Detail label="Date of birth" value={employeeProfile.dateOfBirth} />
          </div>
        </Panel>
        <Panel title="Documents" subtitle="Your verified employment documents" className="profile-details">
          <div className="document-list">
            {employeeProfile.documents.map((document) => <div key={document.id}><FileText size={19} /><span><strong>{document.name}</strong><small>{document.status}</small></span><BadgeCheck size={18} /></div>)}
          </div>
        </Panel>
      </div>
      <Modal
        open={editing}
        title="Edit profile"
        description="Changes are saved directly to your employee JSON file."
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
  const { checkedIn, checkedOut, checkIn, checkOut, employeeDocument, loading } = useWorkspaceSession();

  if (loading) return <main className="app-loading">Loading attendance…</main>;
  if (!employeeDocument) return <EmptyState title="Attendance unavailable" description="Attendance data could not be loaded." icon={<Clock3 size={24} />} />;

  const { summary, history, today } = employeeDocument.attendance;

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
      <div className="metric-grid three"><Metric label="Days present" value={String(summary.daysPresent)} detail={`of ${summary.workingDays} working days`} icon={<Check size={18} />} /><Metric label="Average hours" value={summary.averageHours} detail={`Today: ${today.hours}`} icon={<Clock3 size={18} />} /><Metric label="Attendance rate" value={`${summary.attendanceRate}%`} detail={today.status} icon={<BadgeCheck size={18} />} /></div>
      <Panel title={`${summary.period.split(" ")[0]} attendance`} subtitle="Your daily attendance record">
        <DataTable headers={["Date", "Status", "Check in", "Check out", "Hours"]}>
          {history.map((item) => <tr key={item.id}><td>{formatDate(item.date)}</td><td><StatusBadge status={item.status} /></td><td>{item.checkIn ?? "—"}</td><td>{item.checkOut ?? "—"}</td><td><strong>{item.hours}</strong></td></tr>)}
        </DataTable>
      </Panel>
    </>
  );
}

export function EmployeeLeave() {
  const { employeeDocument, loading, addLeaveRequest } = useWorkspaceSession();
  const [open, setOpen] = useState(false);
  const [type, setType] = useState("Paid Leave");
  const [dates, setDates] = useState("");
  const [duration, setDuration] = useState("1 day");
  const [error, setError] = useState("");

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

  if (loading) return <main className="app-loading">Loading leave data…</main>;
  if (!employeeDocument) return <EmptyState title="Leave data unavailable" description="Leave balances and requests could not be loaded." icon={<CalendarPlus size={24} />} />;

  return (
    <>
      <PageHeading title="Leave & Time Off" description="Plan time away and track your requests." action={<button className="primary-button" onClick={() => setOpen(true)}><CalendarPlus size={17} /> New request</button>} />
      <div className="metric-grid three">
        {employeeDocument.leave.balances.map((balance) => (
          <Metric
            key={balance.type}
            label={balance.type}
            value={`${balance.remaining} days`}
            detail={balance.total === null ? `${balance.used} days used · No allowance limit` : `${balance.used} of ${balance.total} days used`}
          />
        ))}
      </div>
      <Panel title="Leave requests" subtitle="Recent and upcoming requests">
        <DataTable headers={["Leave type", "Dates", "Duration", "Status"]}>
          {employeeDocument.leave.requests.map((request) => (
            <tr key={request.id}>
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
        description="This request is saved to your employee JSON file for HR review."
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
  const { employeeDocument, loading, notify } = useWorkspaceSession();

  const downloadPayslip = (period: string, gross: number, deductions: number, net: number) => {
    downloadText(`${period.replace(" ", "-").toLowerCase()}-payslip.txt`, `${period}\nGross: ${formatInr(gross)}\nDeductions: ${formatInr(deductions)}\nNet: ${formatInr(net)}`);
    notify(`${period} payslip downloaded.`);
  };

  if (loading) return <main className="app-loading">Loading payroll…</main>;
  if (!employeeDocument) return <EmptyState title="Payroll unavailable" description="Payroll data could not be loaded." icon={<Banknote size={24} />} />;

  const { details, history } = employeeDocument.payroll;
  const latestPay = history[0];
  const currentYear = new Date().getFullYear();

  return (
    <>
      <PageHeading title="Payroll" description="View compensation, deductions, and payslips." action={<button className="secondary-button" onClick={() => downloadText(`tax-statement-${currentYear}.txt`, `Tax statement ${currentYear}\nAnnual CTC: ${formatInr(details.annualCtc)}\nMonthly gross: ${formatInr(details.monthlyGross)}\nMonthly deductions: ${formatInr(details.totalDeductions)}\nTax regime: ${details.taxRegime}`)}><Download size={17} /> Tax statement</button>} />
      <Panel className="payroll-hero">
        <div><span>Next payday</span><h2>{formatDate(details.nextPayday)}</h2><p>{latestPay?.status ?? "—"}</p></div>
        <div className="payroll-net"><span>Last net pay</span><strong>{latestPay ? formatInr(latestPay.net) : "—"}</strong><small>{latestPay?.period ?? "—"}</small></div>
      </Panel>
      <div className="metric-grid three"><Metric label="Annual CTC" value={formatInr(details.annualCtc)} detail={details.taxRegime} icon={<WalletCards size={18} />} /><Metric label="Monthly gross" value={formatInr(details.monthlyGross)} detail={`Account ending ${details.bankAccountLast4}`} icon={<Banknote size={18} />} /><Metric label="Total deductions" value={formatInr(details.totalDeductions)} detail={details.currency} icon={<ShieldCheck size={18} />} /></div>
      <Panel title="Payslip history">
        <DataTable headers={["Pay period", "Gross pay", "Deductions", "Net pay", "Status", ""]}>
          {history.map((item) => (
            <tr key={item.id}>
              <td><strong>{item.period}</strong></td>
              <td>{formatInr(item.gross)}</td>
              <td>{formatInr(item.deductions)}</td>
              <td><strong>{formatInr(item.net)}</strong></td>
              <td><StatusBadge status={item.status} /></td>
              <td><button className="icon-button" aria-label={`Download ${item.period} payslip`} onClick={() => downloadPayslip(item.period, item.gross, item.deductions, item.net)}><Download size={17} /></button></td>
            </tr>
          ))}
        </DataTable>
      </Panel>
    </>
  );
}

export function EmployeeSettings() {
  const { employeeDocument, loading, notifications, toggleNotification, changePassword, toggleTwoFactor } = useWorkspaceSession();
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [twoFactorOpen, setTwoFactorOpen] = useState(false);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [error, setError] = useState("");

  const submitPassword = async () => {
    if (current.length < 4 || next.length < 8) {
      setError("Enter your current password and a new password with at least 8 characters.");
      return;
    }
    try {
      await changePassword(current, next);
      setError("");
      setPasswordOpen(false);
      setCurrent("");
      setNext("");
    } catch (passwordError) {
      setError(passwordError instanceof Error ? passwordError.message : "Could not update the password.");
    }
  };

  if (loading) return <main className="app-loading">Loading settings…</main>;
  if (!employeeDocument) return <EmptyState title="Settings unavailable" description="Employee settings could not be loaded." icon={<ShieldCheck size={24} />} />;

  const security = employeeDocument.settings.security;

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
          <div className="security-row"><div><strong>Password</strong><p>Last updated {formatDate(security.passwordUpdatedAt)}</p></div><button className="secondary-button" onClick={() => setPasswordOpen(true)}>Change password</button></div>
          <div className="security-row"><div><strong>Two-step verification</strong><p>{security.twoFactorEnabled ? "Enabled" : "Not enabled"} · {security.activeSessions} active {security.activeSessions === 1 ? "session" : "sessions"}</p></div><button className="secondary-button" onClick={() => setTwoFactorOpen(true)}>{security.twoFactorEnabled ? "Manage" : "Set up"}</button></div>
        </Panel>
      </div>
      <Modal
        open={passwordOpen}
        title="Change password"
        description="Your new password is saved directly to your employee JSON file."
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
        description="This demo stores the setting in your employee JSON file."
        onClose={() => setTwoFactorOpen(false)}
        footer={
          <>
            <button type="button" className="secondary-button" onClick={() => setTwoFactorOpen(false)}>Cancel</button>
            <button type="button" className="primary-button" onClick={() => { toggleTwoFactor(); setTwoFactorOpen(false); }}>
              {security.twoFactorEnabled ? "Disable" : "Enable"}
            </button>
          </>
        }
      >
        <p className="modal-copy">Two-step verification is currently {security.twoFactorEnabled ? "enabled" : "disabled"} for this demo account.</p>
      </Modal>
    </>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return <div><span>{label}</span><strong>{value}</strong></div>;
}

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

function formatInr(value: number) {
  return inrFormatter.format(value);
}

function formatDate(value: string) {
  const date = new Date(value.includes("T") ? value : `${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

function SettingToggle({ title, detail, checked, onToggle }: { title: string; detail: string; checked: boolean; onToggle: () => void }) {
  return <div className="setting-row"><div><strong>{title}</strong><p>{detail}</p></div><button className={`toggle ${checked ? "on" : ""}`} aria-pressed={checked} aria-label={`Toggle ${title}`} onClick={onToggle}><span /></button></div>;
}

export function EmployeePlaceholder() {
  return <EmptyState title="Nothing here yet" description="New items will appear here as your workday unfolds." icon={<UserRound size={24} />} />;
}
