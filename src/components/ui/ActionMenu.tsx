import { useRef, useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { useDismiss } from "../../hooks/useDismiss";

export type ActionMenuItem = {
  label: string;
  onSelect: () => void;
};

export function ActionMenu({ items, label = "More actions" }: { items: ActionMenuItem[]; label?: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(open, () => setOpen(false), ref);

  return (
    <div className="action-menu" ref={ref}>
      <button
        className="icon-button table-action"
        type="button"
        aria-label={label}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <MoreHorizontal size={16} />
      </button>
      {open && (
        <div className="action-menu-list" role="menu">
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                item.onSelect();
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}