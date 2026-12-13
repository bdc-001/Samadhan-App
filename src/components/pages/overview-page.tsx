"use client";

import Link from "next/link";
import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { useAppState, postJson } from "@/components/app-data";
import { RecoveryLedger } from "@/components/samadhan/recovery-ledger";
import { ClaimTable } from "@/components/samadhan/claim-row";
import { HumanRequest } from "@/components/samadhan/human-request";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { SamadhanLogo } from "@/components/brand/logo";
import { SignedOut } from "@/components/layout/signed-out";
import { t } from "@/lib/copy";
import { formatWhen } from "@/components/ui/money";

export function OverviewPage() {
  const { state, error, signedOut, loading, refresh, setState } = useAppState();
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState("");
  const [actionError, setActionError] = useState("");

  if (loading) {
    return (
      <div className="sam-page">
        <PageSkeleton label="Loading your recovery ledger" />
      </div>
    );
  }

  if (signedOut) return <SignedOut />;

  if (!state?.connection) {
    return (
      <div style={{ minHeight: "100vh", background: "var(--canvas)" }}>
        <header style={{ padding: "24px var(--page-padding)", borderBottom: "1px solid var(--line)" }}>
          <SamadhanLogo size={48} />
        </header>
        <main className="sam-page" style={{ maxWidth: 880 }}>
          <p className="type-overline" style={{ color: "var(--tertiary)" }}>
            Independent consumer assistance
          </p>
          <h1 className="type-display-md" style={{ margin: "12px 0" }}>
            Your money. Your rights. Our responsibility.
          </h1>
          <p className="type-body-lg" style={{ maxWidth: 640, color: "var(--secondary)" }}>
            Samadhan finds unresolved refunds, builds the case from your records, and pursues what you are owed after you authorise the work.
          </p>
          <div className="sam-card" style={{ marginTop: 32 }}>
            <h2 className="type-h3" style={{ marginTop: 0 }}>
              Connect a mailbox
            </h2>
            <p className="type-body-md" style={{ color: "var(--muted)" }}>
              Discovery looks through the previous 12 months for refunds, cancellations, duplicate debits, and unresolved complaints.
            </p>
            <Alert tone="info" title="Demonstration mailbox">
              Use the demonstration mailbox to walk through a complete recovery. Sample correspondence is labelled as demonstration data. Gmail stays disconnected in this release.
            </Alert>
            {actionError ? (
              <div style={{ marginTop: 12 }}>
                <Alert tone="danger" title="Could not connect">
                  {actionError}
                </Alert>
              </div>
            ) : null}
            <div style={{ marginTop: 16, display: "flex", gap: 12, flexWrap: "wrap" }}>
              <Button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  setActionError("");
                  setStage("Searching relevant emails");
                  try {
                    const next = await postJson("/api/mailbox/demo");
                    setState(next);
                    setStage("Verifying refund commitments");
                  } catch (err) {
                    setActionError(err instanceof Error ? err.message : "Connection failed.");
                  } finally {
                    setBusy(false);
                    setStage("");
                  }
                }}
              >
                {busy ? stage || "Connecting mailbox..." : "Use demonstration mailbox"}
              </Button>
            </div>
            <p className="type-caption" style={{ color: "var(--muted)", marginTop: 16 }}>
              Samadhan is an independent platform. It is not a government organisation.
            </p>
          </div>
        </main>
      </div>
    );
  }

  const openRequest = state.requests[0];

  return (
    <AppShell actionCount={state.ledger.needsInput} hindi={state.user.language === "hi"} language={state.user.language}>
      <div className="sam-sections">
        <div>
          <h1 className="type-h1" style={{ margin: 0 }}>
            {t(state.user.language, "overview")}
          </h1>
          <p className="type-body-md" style={{ color: "var(--muted)" }}>
            {state.connection.provider.startsWith("demo") ? t(state.user.language, "sampleTitle") : "Mailbox connected"}
          </p>
        </div>
        {error ? (
          <Alert tone="danger" title="Could not load cases">
            {error}
          </Alert>
        ) : null}
        {state.user.outreachStopped ? (
          <Alert tone="warning" title="Outreach is stopped">
            Future messages will not be sent until you reconnect and authorise a case again.
          </Alert>
        ) : null}
        <RecoveryLedger
          potential={state.ledger.potential}
          recovered={state.ledger.recovered}
          active={state.ledger.active}
          recoveredCount={state.ledger.recoveredCount}
          monitoring={state.connection.provider.startsWith("demo") ? t(state.user.language, "sampleTitle") : "Mailbox connected"}
          language={state.user.language}
        />
        {state.connection.provider === "demo" ? (
          <section className="sam-card sam-stack">
            <h2 className="type-h3" style={{ margin: 0 }}>
              {t(state.user.language, "demoClock")}
            </h2>
            <p className="type-body-md" style={{ margin: 0, color: "var(--muted)" }}>
              {state.demoNow ? formatWhen(state.demoNow) : "Current time"}
            </p>
            <p className="type-body-md" style={{ margin: 0 }}>
              {t(state.user.language, "clockLead")}
            </p>
            {actionError ? (
              <Alert tone="danger" title="Could not advance the clock">
                {actionError}
              </Alert>
            ) : null}
            <div>
              <Button
                type="button"
                variant="secondary"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  setActionError("");
                  try {
                    setState(await postJson("/api/demo/clock"));
                  } catch (err) {
                    setActionError(err instanceof Error ? err.message : "Could not advance the demonstration clock.");
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                {busy ? t(state.user.language, "advancingClock") : t(state.user.language, "advanceClock")}
              </Button>
            </div>
          </section>
        ) : null}
        {openRequest ? (
          <HumanRequest
            request={openRequest}
            busy={busy}
            onSubmit={async (value) => {
              setBusy(true);
              try {
                const next = await postJson(`/api/requests/${openRequest.id}`, { response: value });
                setState(next);
              } finally {
                setBusy(false);
              }
            }}
          />
        ) : null}
        {state.cases.length === 0 ? (
          <EmptyState title="You're all caught up" description="No active claims right now." action={<Link href="/discover">Discover claims</Link>} />
        ) : (
          <section>
            {state.connection.provider.startsWith("demo") ? (
              <Alert tone="info" title={t(state.user.language, "sampleTitle")}>
                {t(state.user.language, "sampleBody")}
              </Alert>
            ) : null}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h2 className="type-h2" style={{ margin: 0 }}>
                {t(state.user.language, "yourClaims")}
              </h2>
              <Button type="button" variant="secondary" onClick={() => void refresh()}>
                {t(state.user.language, "refresh")}
              </Button>
            </div>
            <ClaimTable claims={state.cases} language={state.user.language} />
          </section>
        )}
      </div>
    </AppShell>
  );
}
