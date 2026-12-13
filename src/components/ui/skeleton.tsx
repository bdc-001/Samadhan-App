export function Skeleton({ height = 16, width = "100%" }: { height?: number; width?: number | string }) {
  return (
    <span
      aria-hidden="true"
      style={{
        display: "block",
        height,
        width,
        borderRadius: "var(--radius-sm)",
        background: "var(--surface-muted)",
      }}
    />
  );
}

export function PageSkeleton({ label = "Loading" }: { label?: string }) {
  return (
    <div className="sam-sections" aria-busy="true" aria-live="polite">
      <p className="type-body-md" style={{ color: "var(--muted)" }}>
        {label}
      </p>
      <div className="sam-card sam-stack">
        <Skeleton height={16} width="40%" />
        <Skeleton height={36} width="28%" />
        <Skeleton height={16} width="60%" />
      </div>
      <div className="sam-card sam-stack">
        <Skeleton height={56} />
        <Skeleton height={56} />
        <Skeleton height={56} />
      </div>
    </div>
  );
}
