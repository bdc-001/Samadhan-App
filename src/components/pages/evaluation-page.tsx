"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { SignedOut } from "@/components/layout/signed-out";
import { Alert } from "@/components/ui/alert";
import { PageSkeleton } from "@/components/ui/skeleton";

type Result = { checks: { name: string; metric: string; pass: boolean }[]; passed: number; total: number };

export function EvaluationPage() {
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [signedOut, setSignedOut] = useState(false);
  useEffect(() => {
    void fetch("/api/evaluation")
      .then(async (response) => {
        if (response.status === 401) {
          setSignedOut(true);
          return;
        }
        if (!response.ok) throw new Error("Evaluation could not be loaded.");
        setResult((await response.json()) as Result);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Evaluation failed."));
  }, []);
  if (signedOut) return <SignedOut />;
  return (
    <AppShell>
      <div className="sam-sections">
        <h1 className="type-h1" style={{ margin: 0 }}>
          Evaluation
        </h1>
        <p className="type-body-md" style={{ color: "var(--muted)" }}>
          Checks against the synthetic mailbox for discovery, grounding, permissions, injection handling, and resolution rules.
        </p>
        {error ? <Alert tone="danger" title={error} /> : null}
        {!result && !error ? <PageSkeleton label="Running evaluation checks" /> : null}
        {result ? (
          <>
            <Alert tone={result.passed === result.total ? "success" : "warning"} title={`${result.passed} of ${result.total} checks passed`} />
            <div style={{ border: "1px solid var(--line)", borderRadius: 12, overflow: "hidden", background: "var(--surface)" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ background: "var(--surface-warm)", height: 40 }}>
                    <th style={{ textAlign: "left", padding: "12px 16px", fontSize: 12 }}>Check</th>
                    <th style={{ textAlign: "left", padding: "12px 16px", fontSize: 12 }}>Metric</th>
                    <th style={{ textAlign: "left", padding: "12px 16px", fontSize: 12 }}>Result</th>
                  </tr>
                </thead>
                <tbody>
                  {result.checks.map((check) => (
                    <tr key={check.name} style={{ borderTop: "1px solid var(--line)", height: 56 }}>
                      <td style={{ padding: "12px 16px" }}>{check.name}</td>
                      <td style={{ padding: "12px 16px" }}>{check.metric}</td>
                      <td style={{ padding: "12px 16px", color: check.pass ? "var(--success)" : "var(--danger)" }}>{check.pass ? "Passed" : "Failed"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : null}
      </div>
    </AppShell>
  );
}
