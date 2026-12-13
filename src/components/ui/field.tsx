import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <span className="type-label">{label}</span>
      {children}
      {hint && !error ? (
        <span className="type-caption" style={{ color: "var(--muted)" }}>
          {hint}
        </span>
      ) : null}
      {error ? (
        <span className="type-caption" style={{ color: "var(--danger)" }}>
          {error}
        </span>
      ) : null}
    </label>
  );
}

const controlStyle = {
  width: "100%",
  minHeight: "var(--control-lg)",
  padding: "10px 12px",
  border: "1px solid var(--line-control)",
  borderRadius: "var(--radius-md)",
  background: "var(--surface)",
  color: "var(--ink)",
  fontSize: 14,
} as const;

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} style={{ ...controlStyle, ...props.style }} />;
}

export function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} style={{ ...controlStyle, minHeight: 112, ...props.style }} />;
}
