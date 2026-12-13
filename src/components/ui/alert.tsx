import { CircleAlert, CircleCheck, CircleX, Info } from "lucide-react";
import type { ReactNode } from "react";

const styles = {
  success: { bg: "var(--success-soft)", fg: "var(--success)", Icon: CircleCheck },
  warning: { bg: "var(--warning-soft)", fg: "var(--warning)", Icon: CircleAlert },
  danger: { bg: "var(--danger-soft)", fg: "var(--danger)", Icon: CircleX },
  info: { bg: "var(--info-soft)", fg: "var(--info)", Icon: Info },
} as const;

export function Alert({
  tone = "info",
  title,
  children,
}: {
  tone?: keyof typeof styles;
  title: string;
  children?: ReactNode;
}) {
  const style = styles[tone];
  const Icon = style.Icon;
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      style={{
        display: "flex",
        gap: 12,
        padding: 16,
        borderRadius: "var(--radius-md)",
        borderLeft: `3px solid ${style.fg}`,
        background: style.bg,
        color: style.fg,
      }}
    >
      <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
      <div>
        <p style={{ margin: 0, fontSize: 14, fontWeight: 600, lineHeight: "22px" }}>{title}</p>
        {children ? <div style={{ fontSize: 14, fontWeight: 400, lineHeight: "22px" }}>{children}</div> : null}
      </div>
    </div>
  );
}
