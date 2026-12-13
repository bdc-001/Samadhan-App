export function RecoveryPlan({
  objective,
  level,
  steps,
}: {
  objective: string;
  level: number;
  steps: { day: string; action: string }[];
}) {
  return (
    <div className="sam-card">
      <p className="type-overline" style={{ margin: 0, color: "var(--muted)" }}>
        Recovery plan
      </p>
      <h2 className="type-h3" style={{ margin: "8px 0 0" }}>
        {objective}
      </h2>
      <p className="type-body-md" style={{ color: "var(--muted)" }}>
        Current escalation level {level}. Later replies can change the next step.
      </p>
      <ol style={{ margin: "16px 0 0", paddingLeft: 20, display: "flex", flexDirection: "column", gap: 8 }}>
        {steps.map((step) => (
          <li key={step.day + step.action} className="type-body-md">
            <strong>{step.day}.</strong> {step.action}
          </li>
        ))}
      </ol>
    </div>
  );
}
