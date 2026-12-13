"use client";

import { AppShell } from "@/components/layout/app-shell";
import { SignedOut } from "@/components/layout/signed-out";
import { useAppState } from "@/components/app-data";
import { formatWhen } from "@/components/ui/money";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { t } from "@/lib/copy";

export function ActivityPage() {
  const { state, signedOut, loading } = useAppState();
  if (loading) return <div className="sam-page"><PageSkeleton label="Loading activity" /></div>;
  if (signedOut || !state) return <SignedOut />;
  return (
    <AppShell actionCount={state.ledger.needsInput} hindi={state.user.language === "hi"} language={state.user.language}>
      <div className="sam-sections">
        <h1 className="type-h1" style={{ margin: 0 }}>
          {t(state.user.language, "activity")}
        </h1>
        {state.events.length === 0 ? (
          <EmptyState title="No activity yet" description="Agent actions will appear here as cases move forward." />
        ) : (
          <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 12 }}>
            {state.events.map((event) => (
              <li key={event.id} className="sam-card">
                <p className="type-caption" style={{ margin: 0, color: "var(--muted)" }}>
                  {formatWhen(event.created_at)} · {event.organisation} · {event.case_ref}
                </p>
                <h2 className="type-h4" style={{ margin: "4px 0" }}>
                  {event.title}
                </h2>
                <p className="type-body-md" style={{ margin: 0 }}>
                  {event.detail}
                </p>
                <p className="type-caption" style={{ color: "var(--muted)" }}>
                  {event.actor}
                </p>
              </li>
            ))}
          </ol>
        )}
      </div>
    </AppShell>
  );
}
