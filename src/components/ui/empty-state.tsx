import type { ReactNode } from "react";
import { Inbox } from "lucide-react";

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="sam-card" style={{ textAlign: "center", padding: 40 }}>
      <div style={{ display: "flex", justifyContent: "center", color: "var(--muted)", marginBottom: 12 }}>
        {icon ?? <Inbox size={40} strokeWidth={1.5} aria-hidden="true" />}
      </div>
      <h2 className="type-h3" style={{ margin: 0 }}>
        {title}
      </h2>
      <p className="type-body-md" style={{ color: "var(--muted)", margin: "8px 0 16px" }}>
        {description}
      </p>
      {action}
    </div>
  );
}
