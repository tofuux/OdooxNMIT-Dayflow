import { useState, type ReactNode } from "react";
import {
  Banknote,
  Building2,
  ChevronRight,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  UsersRound,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { PageHeading } from "../../components/dashboard/DashboardUI";
import { Modal } from "../../components/ui/Modal";
import { useWorkspaceSession } from "../../context/WorkspaceSessionContext";

type SettingsSection = "organization" | "preferences" | "access" | "payroll";

const navGroups: Array<{
  label: string;
  items: Array<{ id: SettingsSection; label: string; icon: typeof Building2 }>;
}> = [
  {
    label: "General",
    items: [
      { id: "organization", label: "Organization", icon: Building2 },
      { id: "preferences", label: "Workspace preferences", icon: SlidersHorizontal },
    ],
  },
  {
    label: "Administration",
    items: [
      { id: "access", label: "Access & permissions", icon: Shield },
      { id: "payroll", label: "Payroll access", icon: Banknote },
    ],
  },
];

export function AdminSettings() {
  const [section, setSection] = useState<SettingsSection>("organization");

  return (
    <div className="admin-settings">
      <PageHeading
        title="Settings"
        description="Manage your organization, workspace preferences, and administrative access."
        action={
          <div className="workspace-chip">
            <span className="workspace-chip-mark">D</span>
            <div>
              <strong>Dayflow Technologies</strong>
              <span>Workspace settings</span>
            </div>
          </div>
        }
      />

      <div className="settings-workspace">
        <nav className="settings-nav" aria-label="Settings sections">
          {navGroups.map((group) => (
            <div className="settings-nav-group" key={group.label}>
              <span className="settings-nav-label">{group.label}</span>
              {group.items.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  className={`settings-nav-item${section === id ? " active" : ""}`}
                  aria-current={section === id ? "page" : undefined}
                  onClick={() => setSection(id)}
                >
                  <Icon size={16} strokeWidth={1.75} />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="settings-main">
          {section === "organization" && <OrganizationSettings />}
          {section === "preferences" && <PreferencesSettings />}
          {section === "access" && <AccessSettings />}
          {section === "payroll" && <PayrollAccessSettings />}
        </div>
      </div>
    </div>
  );
}

function OrganizationSettings() {
  const { organization, updateOrganization } = useWorkspaceSession();
  const [editing, setEditing] = useState<"org" | "url" | "timezone" | "workWeek" | null>(null);
  const [draft, setDraft] = useState(organization);
  const [error, setError] = useState("");

  const open = (field: typeof editing) => {
    setDraft(organization);
    setError("");
    setEditing(field);
  };

  const save = () => {
    if (editing === "org" && !draft.name.trim()) {
      setError("Enter an organization name.");
      return;
    }
    if (editing === "url" && !draft.url.trim()) {
      setError("Enter a workspace URL.");
      return;
    }
    updateOrganization(draft);
    setEditing(null);
  };

  return (
    <section>
      <div className="org-identity">
        <div className="org-identity-mark">D</div>
        <div className="org-identity-copy">
          <h2>{organization.name}</h2>
          <p>
            <span>248 employees</span>
            <i />
            <span>{organization.country}</span>
          </p>
        </div>
        <button type="button" className="secondary-button" onClick={() => open("org")}>Edit organization</button>
      </div>

      <SettingsGroup title="Workspace details">
        <SettingRow label="Workspace URL" description="Used for sign-in and workspace invites" value={organization.url} onClick={() => open("url")} />
        <SettingRow label="Timezone" description="Applies to attendance, leave, and payroll dates" value={organization.timezone} onClick={() => open("timezone")} />
        <SettingRow label="Work week" description="Standard working days for this organization" value={organization.workWeek} onClick={() => open("workWeek")} />
      </SettingsGroup>

      <Modal
        open={Boolean(editing)}
        title={editing === "org" ? "Edit organization" : "Edit workspace detail"}
        description="Changes stay in this workspace session and are not saved to a database."
        onClose={() => setEditing(null)}
        footer={
          <>
            <button type="button" className="secondary-button" onClick={() => setEditing(null)}>Cancel</button>
            <button type="button" className="primary-button" onClick={save}>Save</button>
          </>
        }
      >
        {editing === "org" && (
          <>
            <label className="field"><span>Organization name</span><input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></label>
            <label className="field"><span>Country</span><input value={draft.country} onChange={(event) => setDraft({ ...draft, country: event.target.value })} /></label>
          </>
        )}
        {editing === "url" && <label className="field"><span>Workspace URL</span><input value={draft.url} onChange={(event) => setDraft({ ...draft, url: event.target.value })} /></label>}
        {editing === "timezone" && (
          <label className="field">
            <span>Timezone</span>
            <select value={draft.timezone} onChange={(event) => setDraft({ ...draft, timezone: event.target.value })}>
              <option>Asia/Kolkata (IST)</option>
              <option>UTC</option>
              <option>America/New_York (EST)</option>
            </select>
          </label>
        )}
        {editing === "workWeek" && (
          <label className="field">
            <span>Work week</span>
            <select value={draft.workWeek} onChange={(event) => setDraft({ ...draft, workWeek: event.target.value })}>
              <option>Monday–Friday</option>
              <option>Sunday–Thursday</option>
              <option>Monday–Saturday</option>
            </select>
          </label>
        )}
        {error && <small className="field-error">{error}</small>}
      </Modal>
    </section>
  );
}

function PreferencesSettings() {
  const { organization } = useWorkspaceSession();
  return (
    <section>
      <SettingsIntro
        title="Workspace preferences"
        description="Defaults that apply across People Operations for this organization."
      />
      <SettingsGroup>
        <SettingRow label="Default timezone" description="Shown on attendance and payroll records" value={organization.timezone} />
        <SettingRow label="Work week" description="Used for leave and coverage planning" value={organization.workWeek} />
        <SettingRow label="Country" description="Employment and payroll region" value={organization.country} />
      </SettingsGroup>
    </section>
  );
}

function AccessSettings() {
  const [group, setGroup] = useState<string | null>(null);
  return (
    <section>
      <SettingsIntro
        title="Access & permissions"
        description="Control who can manage sensitive areas of your workspace."
      />
      <div className="settings-list">
        <AccessRow icon={<ShieldCheck size={16} />} title="HR Administrators" detail="4 members · Full workspace access" action="Manage" onAction={() => setGroup("HR Administrators")} />
        <AccessRow icon={<Banknote size={16} />} title="Payroll Managers" detail="2 members · Can manage payroll" action="Manage" onAction={() => setGroup("Payroll Managers")} />
      </div>
      <MembersModal title={group} onClose={() => setGroup(null)} />
    </section>
  );
}

function PayrollAccessSettings() {
  const navigate = useNavigate();
  const [group, setGroup] = useState<string | null>(null);
  return (
    <section>
      <SettingsIntro
        title="Payroll access"
        description="Decide who can prepare, review, and run organization-wide payroll."
      />
      <div className="settings-list">
        <AccessRow icon={<UsersRound size={16} />} title="Payroll Managers" detail="2 members · Can process payroll for 248 employees" action="Manage" onAction={() => setGroup("Payroll Managers")} />
        <AccessRow icon={<Banknote size={16} />} title="August payroll" detail="Review in progress · Scheduled for Aug 31" action="View payroll" onAction={() => navigate("/admin/payroll")} />
      </div>
      <MembersModal title={group} onClose={() => setGroup(null)} />
    </section>
  );
}

function MembersModal({ title, onClose }: { title: string | null; onClose: () => void }) {
  const members = title === "Payroll Managers"
    ? ["Aisha Khan", "Dev Malhotra"]
    : ["Aisha Khan", "Noor Siddiqui", "Meera Iyer", "Zoya Rahman"];
  return (
    <Modal
      open={Boolean(title)}
      title={title ?? "Members"}
      description="Membership is shown from current workspace data and is not edited in the database."
      onClose={onClose}
      footer={<button type="button" className="secondary-button" onClick={onClose}>Close</button>}
    >
      <div className="detail-list">
        {members.map((name) => <p key={name}><span>Member</span><strong>{name}</strong></p>)}
      </div>
    </Modal>
  );
}

function SettingsIntro({ title, description }: { title: string; description: string }) {
  return (
    <div className="settings-intro">
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  );
}

function SettingsGroup({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="settings-group">
      {title && <h3>{title}</h3>}
      <div className="settings-list">{children}</div>
    </div>
  );
}

function SettingRow({
  label,
  description,
  value,
  onClick,
}: {
  label: string;
  description?: string;
  value: string;
  onClick?: () => void;
}) {
  const content = (
    <>
      <div>
        <strong>{label}</strong>
        {description && <p>{description}</p>}
      </div>
      <span>{value}</span>
      {onClick && <ChevronRight size={16} aria-hidden="true" />}
    </>
  );

  if (!onClick) return <div className="setting-line">{content}</div>;

  return (
    <button type="button" className="setting-line" onClick={onClick}>
      {content}
    </button>
  );
}

function AccessRow({
  icon,
  title,
  detail,
  action,
  onAction,
}: {
  icon: ReactNode;
  title: string;
  detail: string;
  action: string;
  onAction: () => void;
}) {
  return (
    <div className="access-line">
      <span className="access-line-icon">{icon}</span>
      <div>
        <strong>{title}</strong>
        <p>{detail}</p>
      </div>
      <button type="button" className="secondary-button" onClick={onAction}>{action}</button>
    </div>
  );
}
