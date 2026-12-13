"use client";

import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { postJson, useAppState } from "@/components/app-data";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/skeleton";

export function ConnectionsPage() {
  const { state, loading, setState } = useAppState();
  const [busy, setBusy] = useState(false);
  if (loading || !state) return <div className="sam-page"><PageSkeleton label="Loading connections" /></div>;
  return (
    <AppShell actionCount={state.ledger.needsInput} hindi={state.user.language === "hi"}>
      <div className="sam-sections">
        <h1 className="type-h1" style={{ margin: 0 }}>
          Connections
        </h1>
        <section className="sam-card">
          <h2 className="type-h3" style={{ marginTop: 0 }}>
            Mailbox
          </h2>
          <p className="type-body-md">
            {state.connection ? `${state.connection.account_label} is connected.` : "No mailbox is connected."}
          </p>
          {state.connection?.provider === "demo" ? (
            <Alert tone="info" title="Demonstration mailbox">
              This connection uses sample correspondence so the recovery journey can be reviewed without a Gmail account.
            </Alert>
          ) : null}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 16 }}>
            <Button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  setState(await postJson("/api/mailbox/demo"));
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy ? "Searching relevant emails" : "Use demonstration mailbox"}
            </Button>
            {state.gmailConfigured ? (
              <a href="/api/gmail/start">Connect Gmail</a>
            ) : (
              <Button type="button" variant="secondary" disabled>
                Connect Gmail
              </Button>
            )}
            <Button
              type="button"
              variant="secondary"
              disabled={!state.connection}
              onClick={async () => setState(await postJson("/api/mailbox/disconnect"))}
            >
              Disconnect
            </Button>
          </div>
          {!state.gmailConfigured ? (
            <p className="type-caption" style={{ color: "var(--muted)" }}>
              Gmail connection becomes available when Google client credentials are configured.
            </p>
          ) : null}
        </section>
      </div>
    </AppShell>
  );
}
