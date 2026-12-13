import { Money } from "@/components/ui/money";

export function RecoveryLedger({
  potential,
  recovered,
  active,
  recoveredCount,
  monitoring,
}: {
  potential: number;
  recovered: number;
  active: number;
  recoveredCount: number;
  monitoring: string;
}) {
  return (
    <section className="sam-card" aria-label="Recovery ledger">
      <p className="type-overline" style={{ margin: 0, color: "var(--muted)" }}>
        Recovery ledger
      </p>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 16,
          marginTop: 16,
        }}
      >
        <div>
          <p className="type-label" style={{ margin: 0, color: "var(--muted)" }}>
            Money potentially recoverable
          </p>
          <p className="financial-value financial-value-lg" style={{ margin: "8px 0 0", fontSize: 40, lineHeight: "44px" }}>
            <Money amount={potential} size={40} />
          </p>
          <p className="type-caption" style={{ color: "var(--muted)", margin: "8px 0 0" }}>
            {monitoring}
          </p>
        </div>
        <div>
          <p className="type-label" style={{ margin: 0, color: "var(--muted)" }}>
            Recovered
          </p>
          <p style={{ margin: "8px 0 0", color: "var(--success)" }}>
            <Money amount={recovered} size={32} />
          </p>
          <p className="type-caption" style={{ color: "var(--muted)", margin: "8px 0 0" }}>
            Verified across {recoveredCount} {recoveredCount === 1 ? "recovery" : "recoveries"}
          </p>
        </div>
        <div>
          <p className="type-label" style={{ margin: 0, color: "var(--muted)" }}>
            Active claims
          </p>
          <p className="financial-value" style={{ margin: "8px 0 0", fontSize: 32, lineHeight: "40px" }}>
            {String(active).padStart(2, "0")}
          </p>
          <p className="type-caption" style={{ color: "var(--muted)", margin: "8px 0 0" }}>
            Potential and recovered amounts are kept separate
          </p>
        </div>
      </div>
    </section>
  );
}
