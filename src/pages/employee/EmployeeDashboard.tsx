import { useEffect, useState } from "react";
import { ArrowUpRight, Banknote, CalendarDays, Clock3, LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useWorkspaceSession } from "../../context/WorkspaceSessionContext";
import type { ActivityItem, AttendanceRecord, LeaveBalance } from "../../types/dayflow";

function greetingForHour(hour: number) {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function formatHours(start: number | null, end: number | null) {
  if (!start) return "0h 00m";
  const elapsed = Math.max(0, (end ?? Date.now()) - start);
  const hours = Math.floor(elapsed / 3_600_000);
  const minutes = Math.floor((elapsed % 3_600_000) / 60_000);
  return `${hours}h ${String(minutes).padStart(2, "0")}m`;
}

function activityPath(title: string) {
  if (title.includes("Payslip")) return "/employee/payroll";
  if (title.includes("Leave")) return "/employee/leave";
  if (title.includes("Profile")) return "/employee/profile";
  return "/employee/attendance";
}

export function EmployeeDashboard() {
  const navigate = useNavigate();
  const session = useWorkspaceSession();
  const document = session.employeeDocument;
  const now = new Date();
  const firstName = document?.profile.name.split(" ")[0];
  const todayLabel = now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

  if (session.loading) return <main className="app-loading">Loading your dashboard…</main>;
  if (!document) return <main className="app-loading">Employee data is unavailable.</main>;

  return (
    <div className="employee-home">
      <header className="employee-home-header">
        <div>
          <h1>{greetingForHour(now.getHours())}, {firstName}</h1>
          <p>{todayLabel} · Here's your workday at a glance.</p>
        </div>
        <div className="employee-home-status">
          <span className={`live-dot ${session.checkedIn && !session.checkedOut ? "on" : ""}`} />
          <div>
            <strong>{session.checkedOut ? "Checked out" : session.checkedIn ? "At work" : "Not checked in"}</strong>
            <small>{document.profile.employment.employeeId}</small>
          </div>
        </div>
      </header>

      <TodayWorkCard />

      <div className="quick-actions">
        <span>Quick actions</span>
        <div>
          <button type="button" className="ghost-action" onClick={() => navigate("/employee/leave")}><CalendarDays size={15} /> Request Leave</button>
          <button type="button" className="ghost-action" onClick={() => navigate("/employee/attendance")}><Clock3 size={15} /> View Attendance</button>
          <button type="button" className="ghost-action" onClick={() => navigate("/employee/payroll")}><Banknote size={15} /> View Payslip</button>
        </div>
      </div>

      <LeaveBalanceCard balances={document.dashboard.leaveBalances} onRequest={() => navigate("/employee/leave")} />
      <WeekTimeline week={document.dashboard.week} />
      <ActivityTimeline activity={document.dashboard.activity} onSelect={(title) => navigate(activityPath(title))} />
    </div>
  );
}

function TodayWorkCard() {
  const { checkedIn, checkedOut, checkIn, checkOut, checkInTime, checkOutTime, checkInAt, checkOutAt, employeeDocument } = useWorkspaceSession();
  const [hours, setHours] = useState(() => formatHours(checkInAt, checkOutAt));
  const todayLabel = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

  useEffect(() => {
    setHours(formatHours(checkInAt, checkOutAt));
    if (!checkedIn || checkedOut || !checkInAt) return;
    const timer = window.setInterval(() => setHours(formatHours(checkInAt, null)), 30_000);
    return () => window.clearInterval(timer);
  }, [checkedIn, checkedOut, checkInAt, checkOutAt]);

  const headline = !checkedIn ? "—" : (checkedOut ? checkOutTime : checkInTime);
  const caption = !checkedIn ? "Ready to start your day" : checkedOut ? "Checked out" : "Checked in";
  const today = employeeDocument?.attendance.today;

  return (
    <section className="today-work">
      <div className="today-work-top">
        <div>
          <span className="section-kicker">Today's work</span>
          <p>{todayLabel}</p>
        </div>
        <span className={`work-chip${checkedIn && !checkedOut ? " live" : ""}`}>
          <i />
          {checkedOut ? "Day complete" : checkedIn ? "Live" : "Awaiting check-in"}
        </span>
      </div>

      <div className="today-work-time">
        <strong>{headline}</strong>
        <span>{caption}</span>
      </div>

      <div className="today-work-stats">
        <div><span>Check-in</span><strong>{checkInTime ?? "—"}</strong></div>
        <div><span>Check-out</span><strong>{checkOutTime ?? "—"}</strong></div>
        <div><span>Hours today</span><strong>{checkedIn && !checkedOut ? hours : (today?.hours ?? "—")}</strong></div>
      </div>

      {!checkedIn ? (
        <button type="button" className="primary-button today-work-cta" onClick={checkIn}>
          <Clock3 size={17} /> Check In
        </button>
      ) : checkedOut ? (
        <button type="button" className="primary-button today-work-cta" disabled>
          <Clock3 size={17} /> Day complete
        </button>
      ) : (
        <button type="button" className="primary-button today-work-cta" onClick={checkOut}>
          <LogOut size={17} /> Check Out
        </button>
      )}
    </section>
  );
}

function LeaveBalanceCard({ balances, onRequest }: { balances: LeaveBalance[]; onRequest: () => void }) {
  return (
    <section className="leave-card">
      <div className="panel-header">
        <h2>Leave balance</h2>
        <button type="button" className="text-button" onClick={onRequest}>Request leave →</button>
      </div>
      <div className="leave-visual-list">
        {balances.map((item) => {
          const percent = item.total ? Math.round((item.remaining / item.total) * 100) : 0;
          return (
            <button type="button" className="leave-visual-row" key={item.type} onClick={onRequest}>
              <div>
                <strong>{item.type}</strong>
                <p>{item.remaining} days remaining</p>
              </div>
              <div className={`leave-bar ${item.tone}`}><span style={{ width: `${percent}%` }} /></div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function WeekTimeline({ week }: { week: AttendanceRecord[] }) {
  const today = new Date().toISOString().slice(0, 10);
  const dates = week.map((item) => new Date(`${item.date}T00:00:00`)).filter((date) => !Number.isNaN(date.getTime()));
  const range = dates.length
    ? `${dates.at(-1)?.toLocaleDateString("en-US", { month: "long", day: "numeric" })}–${dates[0].toLocaleDateString("en-US", { day: "numeric" })}`
    : "";

  return (
    <section className="week-card">
      <div className="panel-header">
        <div>
          <h2>This week</h2>
          {range && <p>{range}</p>}
        </div>
      </div>
      <div className="week-timeline">
        {week.map((item) => {
          const isToday = item.date === today;
          const tone = item.status.toLowerCase().replace("-", "");
          return (
            <div key={item.id} className={`week-col${isToday ? " is-today" : ""}`}>
              <span>{item.day}</span>
              <strong>{new Date(`${item.date}T00:00:00`).getDate()}</strong>
              <i className={`day-status ${tone}`} />
              <em>{isToday ? "Today" : item.status}</em>
              <small>{item.hours}</small>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function ActivityTimeline({ activity, onSelect }: { activity: ActivityItem[]; onSelect: (title: string) => void }) {
  return (
    <section className="activity-card">
      <div className="panel-header">
        <h2>Recent activity</h2>
      </div>
      <div className="activity-timeline">
        {activity.map((item) => (
          <button type="button" className="timeline-item" key={item.id} onClick={() => onSelect(item.title)}>
            <span className="timeline-dot" />
            <div>
              <strong>{item.title}</strong>
              <p>{item.detail}</p>
            </div>
            <ArrowUpRight size={15} />
          </button>
        ))}
      </div>
    </section>
  );
}
