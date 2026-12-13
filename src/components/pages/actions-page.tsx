"use client";

import { useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { SignedOut } from "@/components/layout/signed-out";
import { postJson, useAppState } from "@/components/app-data";
import { HumanRequest } from "@/components/samadhan/human-request";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { t } from "@/lib/copy";
import { formatWhen } from "@/components/ui/money";

export function ActionsPage() {
  const { state, signedOut, loading, setState } = useAppState();
  const [busy, setBusy] = useState(false);
  if (loading) return <div className="sam-page"><PageSkeleton label="Loading requests" /></div>;
  if (signedOut || !state) return <SignedOut />;
  return (
    <AppShell actionCount={state.ledger.needsInput} hindi={state.user.language === "hi"} language={state.user.language}>
      <div className="sam-sections">
        <h1 className="type-h1" style={{ margin: 0 }}>
          {t(state.user.language, "actions")}
        </h1>
        {(state.notifications ?? []).length > 0 ? (
          <section className="sam-stack">
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
              <h2 className="type-h3" style={{ margin: 0 }}>
                {t(state.user.language, "inAppNotices")}
              </h2>
              <Button type="button" variant="secondary" size="sm" onClick={() => void postJson("/api/notifications/read").then(setState)}>
                {t(state.user.language, "markRead")}
              </Button>
            </div>
            {(state.notifications ?? []).map((item) => (
              <article key={item.id} className="sam-card">
                <h3 className="type-h4" style={{ margin: 0 }}>
                  {item.title}
                </h3>
                <p className="type-body-md" style={{ margin: "4px 0 0" }}>
                  {item.body}
                </p>
              </article>
            ))}
          </section>
        ) : null}
        {state.requests.length === 0 ? (
          <EmptyState title={t(state.user.language, "caughtUp")} description={t(state.user.language, "noRequests")} />
        ) : (
          state.requests.map((request) => (
            <div key={request.id} className="sam-stack">
              <HumanRequest
                request={request}
                busy={busy}
                onSubmit={async (value) => {
                  setBusy(true);
                  try {
                    setState(await postJson(`/api/requests/${request.id}`, { response: value }));
                  } finally {
                    setBusy(false);
                  }
                }}
              />
              <Link href={`/cases/${request.case_id}`}>View case</Link>
            </div>
          ))
        )}
        {(state.scheduled ?? []).length > 0 ? (
          <section className="sam-stack">
            <h2 className="type-h3" style={{ margin: 0 }}>
              {t(state.user.language, "scheduled")}
            </h2>
            {(state.scheduled ?? []).map((item) => (
              <article key={item.id} className="sam-card">
                <p className="type-caption" style={{ margin: 0, color: "var(--muted)" }}>
                  {item.organisation} · {item.case_ref}
                </p>
                <h3 className="type-h4" style={{ margin: "4px 0" }}>
                  {item.action === "SCHEDULE_FOLLOWUP" ? "Follow-up" : item.action.replaceAll("_", " ").toLowerCase()}
                </h3>
                <p className="type-body-md" style={{ margin: 0 }}>
                  {item.due ? t(state.user.language, "due") : t(state.user.language, "waiting")} · {formatWhen(item.run_at)}
                </p>
                <Link href={`/cases/${item.case_id}`}>{t(state.user.language, "viewCase")}</Link>
              </article>
            ))}
          </section>
        ) : null}
        <Button type="button" variant="tertiary" onClick={() => void fetch("/api/state").then((response) => response.json()).then(setState)}>
          Refresh requests
        </Button>
      </div>
    </AppShell>
  );
}
