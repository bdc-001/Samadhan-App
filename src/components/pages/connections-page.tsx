"use client";

import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { SignedOut } from "@/components/layout/signed-out";
import { postJson, useAppState } from "@/components/app-data";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/skeleton";
import { t } from "@/lib/copy";

export function ConnectionsPage() {
  const { state, signedOut, loading, setState } = useAppState();
  const [busy, setBusy] = useState(false);
  const [mailMessage, setMailMessage] = useState("");
  const [mailError, setMailError] = useState("");
  if (loading) return <div className="sam-page"><PageSkeleton label="Loading connections" /></div>;
  if (signedOut || !state) return <SignedOut />;
  return (
    <AppShell actionCount={state.ledger.needsInput} hindi={state.user.language === "hi"} language={state.user.language}>
      <div className="sam-sections">
        <h1 className="type-h1" style={{ margin: 0 }}>
          {t(state.user.language, "connections")}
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
            <Button type="button" variant="secondary" disabled>
              Connect Gmail
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={!state.connection}
              onClick={async () => setState(await postJson("/api/mailbox/disconnect"))}
            >
              Disconnect
            </Button>
          </div>
          <p className="type-caption" style={{ color: "var(--muted)" }}>
            {t(state.user.language, "gmailClosed")}
          </p>
        </section>
        <section className="sam-card sam-stack">
          <h2 className="type-h3" style={{ margin: 0 }}>
            Other demonstration channels
          </h2>
          <p className="type-body-md" style={{ margin: 0 }}>
            Outlook and WhatsApp here are sample channels. Messages are stored in Samadhan and are not sent to a live account.
          </p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  setState(await postJson("/api/mailbox/channel", { channel: "outlook" }));
                } finally {
                  setBusy(false);
                }
              }}
            >
              {t(state.user.language, "outlookChannel")}
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  setState(await postJson("/api/mailbox/channel", { channel: "whatsapp" }));
                } finally {
                  setBusy(false);
                }
              }}
            >
              {t(state.user.language, "whatsappChannel")}
            </Button>
          </div>
          {(state.channels ?? [])
            .filter((item) => item.provider !== "demo")
            .map((item) => (
              <p key={item.provider} className="type-caption" style={{ margin: 0, color: "var(--muted)" }}>
                {item.account_label} is connected.
              </p>
            ))}
        </section>
        {state.connection?.provider === "demo" ? (
          <section className="sam-card sam-stack">
            <h2 className="type-h3" style={{ margin: 0 }}>
              {t(state.user.language, "laterMail")}
            </h2>
            <p className="type-body-md" style={{ margin: 0 }}>
              {t(state.user.language, "laterMailLead")}
            </p>
            {mailError ? (
              <Alert tone="danger" title="Could not deliver later mail">
                {mailError}
              </Alert>
            ) : null}
            {mailMessage ? <Alert tone="info" title={mailMessage} /> : null}
            <div>
              <Button
                type="button"
                variant="secondary"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  setMailError("");
                  try {
                    const next = await postJson("/api/discovery/run");
                    setState(next);
                    setMailMessage(next.mailCheck?.summary ?? "Later mail checked.");
                  } catch (err) {
                    setMailError(err instanceof Error ? err.message : "Could not deliver later mail.");
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                {busy ? t(state.user.language, "checkingMail") : t(state.user.language, "deliverLater")}
              </Button>
            </div>
          </section>
        ) : null}
      </div>
    </AppShell>
  );
}
