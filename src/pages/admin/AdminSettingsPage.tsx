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
import type { PublicHrDocument } from "../../types/dayflow";

type SettingsSection = "organization" | "preferences" | "access" | "payroll";
type AccessGroup = PublicHrDocument["accessGroups"][number];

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
  const { hrDocument } = useWorkspaceSession();
  const organizationName = hrDocument?.organization.name ?? "";

  return (
    <div className="admin-settings">
      <PageHeading
        title="Settings"
        description="Manage your organization, workspace preferences, and administrative access."
        action={
          <div className="workspace-chip">
            <span className="workspace-chip-mark">{organizationName.charAt(0).toUpperCase()}</span>
            <div>
              <strong>{organizationName}</strong>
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
  const { organization, updateOrganization, employees } = useWorkspaceSession();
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
        <div className="org-identity-mark">{organization.name.charAt(0).toUpperCase()}</div>
        <div className="org-identity-copy">
          <h2>{organization.name}</h2>
          <p>
            <span>{employees.length} employees</span>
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
        description="Changes are saved directly to the HR JSON file."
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
            <input value={draft.timezone} onChange={(event) => setDraft({ ...draft, timezone: event.target.value })} />
          </label>
        )}
        {editing === "workWeek" && (
          <label className="field">
            <span>Work week</span>
            <input value={draft.workWeek} onChange={(event) => setDraft({ ...draft, workWeek: event.target.value })} />
          </label>
        )}
        {error && <small className="field-error">{error}</small>}
      </Modal>
    </section>
  );
}

function PreferencesSettings() {
  const { organization, hrDocument } = useWorkspaceSession();
  const workspace = hrDocument?.settings.workspace;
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
        <SettingRow label="Locale" description="Formatting locale for this workspace" value={workspace?.locale ?? ""} />
        <SettingRow label="Date format" description="Default date display format" value={workspace?.dateFormat ?? ""} />
        <SettingRow label="Fiscal year starts" description="Beginning of the reporting year" value={workspace?.fiscalYearStartsIn ?? ""} />
      </SettingsGroup>
    </section>
  );
}

function AccessSettings() {
  const { hrDocument } = useWorkspaceSession();
  const [group, setGroup] = useState<AccessGroup | null>(null);
  const groups = hrDocument?.accessGroups ?? [];
  return (
    <section>
      <SettingsIntro
        title="Access & permissions"
        description="Control who can manage sensitive areas of your workspace."
      />
      <div className="settings-list">
        {groups.map((accessGroup, index) => (
          <AccessRow
            key={accessGroup.id}
            icon={index === 0 ? <ShieldCheck size={16} /> : <Banknote size={16} />}
            title={accessGroup.name}
            detail={`${accessGroup.members.length} members · ${accessGroup.description}`}
            action="Manage"
            onAction={() => setGroup(accessGroup)}
          />
        ))}
      </div>
      <MembersModal group={group} onClose={() => setGroup(null)} />
    </section>
  );
}

function PayrollAccessSettings() {
  const navigate = useNavigate();
  const { hrDocument, employees } = useWorkspaceSession();
  const [group, setGroup] = useState<AccessGroup | null>(null);
  const payroll = hrDocument?.payroll.current;
  const payrollGroups = (hrDocument?.accessGroups ?? []).filter((accessGroup) =>
    `${accessGroup.name} ${accessGroup.description} ${accessGroup.permissions.join(" ")}`.toLowerCase().includes("payroll"),
  );
  return (
    <section>
      <SettingsIntro
        title="Payroll access"
        description="Decide who can prepare, review, and run organization-wide payroll."
      />
      <div className="settings-list">
        {payrollGroups.map((accessGroup) => (
          <AccessRow
            key={accessGroup.id}
            icon={<UsersRound size={16} />}
            title={accessGroup.name}
            detail={`${accessGroup.members.length} members · ${accessGroup.description} · ${employees.length} employees`}
            action="Manage"
            onAction={() => setGroup(accessGroup)}
          />
        ))}
        {payroll && <AccessRow icon={<Banknote size={16} />} title={`${payroll.period} payroll`} detail={`${payroll.status} · Scheduled for ${payroll.scheduledFor}`} action="View payroll" onAction={() => navigate("/admin/payroll")} />}
      </div>
      <MembersModal group={group} onClose={() => setGroup(null)} />
    </section>
  );
}

function MembersModal({ group, onClose }: { group: AccessGroup | null; onClose: () => void }) {
  return (
    <Modal
      open={Boolean(group)}
      title={group?.name ?? "Members"}
      description="Membership is loaded from the HR JSON file."
      onClose={onClose}
      footer={<button type="button" className="secondary-button" onClick={onClose}>Close</button>}
    >
      <div className="detail-list">
        {(group?.members ?? []).map((member) => <p key={member.userId}><span>Member</span><strong>{member.name}</strong></p>)}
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
