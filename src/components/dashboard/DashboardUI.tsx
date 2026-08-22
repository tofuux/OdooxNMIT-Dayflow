import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { ActionMenu, type ActionMenuItem } from "../ui/ActionMenu";

export function PageHeading({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action ? <div className="page-heading-action">{action}</div> : null}
    </div>
  );
}

export function Panel({
  title,
  subtitle,
  action,
  children,
  className = "",
}: {
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`panel ${className}`}>
      {(title || action) && (
        <div className="panel-header">
          <div>
            {title && <h2>{title}</h2>}
            {subtitle && <p>{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Metric({
  label,
  value,
  detail,
  icon,
}: {
  label: string;
  value: string;
  detail?: string;
  icon?: ReactNode;
}) {
  return (
    <div className="metric">
      <div className="metric-top">
        <span>{label}</span>
        {icon ? <span className="metric-icon">{icon}</span> : null}
      </div>
      <strong>{value}</strong>
      {detail && <small>{detail}</small>}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const tone = status.toLowerCase().replace(/\s+/g, "-");
  return <span className={`status status-${tone}`}>{status}</span>;
}

export function ActivityList({
  items,
  onSelect,
}: {
  items: Array<{ title: string; detail: string }>;
  onSelect?: (item: { title: string; detail: string }) => void;
}) {
  return (
    <div className="activity-list">
      {items.map((item) => (
        <button
          type="button"
          className="activity-item"
          key={`${item.title}-${item.detail}`}
          onClick={() => onSelect?.(item)}
        >
          <span className="activity-dot" />
          <div className="activity-copy">
            <strong>{item.title}</strong>
            <p>{item.detail}</p>
          </div>
          <span className="activity-arrow" aria-hidden="true">
            <ArrowUpRight size={15} />
          </span>
        </button>
      ))}
    </div>
  );
}

export function DataTable({
  headers,
  children,
  className = "",
}: {
  headers: string[];
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`table-wrap ${className}`.trim()}>
      <table>
        <thead>
          <tr>{headers.map((header) => <th key={header}>{header}</th>)}</tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function TableMenu({ items }: { items: ActionMenuItem[] }) {
  return <ActionMenu items={items} />;
}

export function EmptyState({ title, description, icon }: { title: string; description: string; icon: ReactNode }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">{icon}</div>
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}
