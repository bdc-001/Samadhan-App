import Link from "next/link";
import { Money } from "@/components/ui/money";
import { StatusTag } from "@/components/ui/status";
import { t } from "@/lib/copy";

export type ClaimSummary = {
  id: string;
  case_ref: string;
  organisation: string;
  issue: string;
  status: string;
  potential_recovery: number;
  confirmed_recovery: number;
  next_action_label: string | null;
};

export function ClaimTable({ claims, language }: { claims: ClaimSummary[]; language?: string }) {
  return (
    <>
      <div className="sam-claim-cards">
        {claims.map((claim) => (
          <Link
            key={claim.id}
            href={`/cases/${claim.id}`}
            className="sam-card"
            style={{ display: "block", textDecoration: "none", color: "inherit" }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start" }}>
              <div>
                <div style={{ fontWeight: 600 }}>{claim.organisation}</div>
                <div className="type-caption" style={{ color: "var(--muted)" }}>
                  {claim.case_ref}
                </div>
              </div>
              <Money amount={claim.status === "recovered" ? claim.confirmed_recovery : claim.potential_recovery} />
            </div>
            <p className="type-body-md" style={{ margin: "8px 0" }}>
              {claim.issue}
            </p>
            <StatusTag status={claim.status} language={language} />
            {claim.next_action_label ? (
              <p className="type-caption" style={{ color: "var(--muted)", margin: "8px 0 0" }}>
                {claim.next_action_label}
              </p>
            ) : null}
            <p className="type-label" style={{ margin: "12px 0 0", color: "var(--primary)" }}>
              {t(language, "viewCase")}
            </p>
          </Link>
        ))}
      </div>
      <div className="sam-claim-table" style={{ overflowX: "auto", border: "1px solid var(--line)", borderRadius: "var(--radius-lg)", background: "var(--surface)" }}>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ background: "var(--surface-warm)", height: 40 }}>
            {[t(language, "organisation"), t(language, "issue"), t(language, "status"), t(language, "amount"), ""].map((heading) => (
              <th
                key={heading || "action"}
                style={{
                  textAlign: heading === t(language, "amount") ? "right" : "left",
                  padding: "12px 16px",
                  fontSize: 12,
                  fontWeight: 500,
                  color: "var(--muted)",
                  borderBottom: "1px solid var(--line)",
                }}
              >
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {claims.map((claim) => (
            <tr key={claim.id} style={{ height: 64, borderBottom: "1px solid var(--line)" }}>
              <td style={{ padding: "12px 16px", fontSize: 14 }}>
                <div style={{ fontWeight: 600 }}>{claim.organisation}</div>
                <div className="type-caption" style={{ color: "var(--muted)" }}>
                  {claim.case_ref}
                </div>
              </td>
              <td style={{ padding: "12px 16px", fontSize: 14 }}>{claim.issue}</td>
              <td style={{ padding: "12px 16px" }}>
                <StatusTag status={claim.status} language={language} />
                {claim.next_action_label ? (
                  <div className="type-caption" style={{ color: "var(--muted)", marginTop: 4 }}>
                    {claim.next_action_label}
                  </div>
                ) : null}
              </td>
              <td style={{ padding: "12px 16px", textAlign: "right" }}>
                <Money amount={claim.status === "recovered" ? claim.confirmed_recovery : claim.potential_recovery} />
              </td>
              <td style={{ padding: "12px 16px", textAlign: "right" }}>
                <Link href={`/cases/${claim.id}`} style={{ fontSize: 14, fontWeight: 600, textDecoration: "none" }}>
                  {t(language, "viewCase")}
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    </>
  );
}
