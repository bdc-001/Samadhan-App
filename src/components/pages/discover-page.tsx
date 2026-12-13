"use client";

import { useMemo, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { SignedOut } from "@/components/layout/signed-out";
import { postJson, useAppState } from "@/components/app-data";
import { ClaimTable } from "@/components/samadhan/claim-row";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { TextInput } from "@/components/ui/field";
import { t } from "@/lib/copy";

export function DiscoverPage() {
  const { state, signedOut, loading, setState } = useAppState();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [checkError, setCheckError] = useState("");

  const claims = useMemo(() => {
    const list = state?.cases ?? [];
    return list.filter((item) => {
      const matches = `${item.organisation} ${item.issue} ${item.transaction_id}`.toLowerCase().includes(query.toLowerCase());
      if (!matches) return false;
      if (filter === "needs") return item.status === "needs_input" || item.status === "ready_for_approval";
      if (filter === "active") return !["recovered", "already_resolved", "closed"].includes(item.status);
      if (filter === "recovered") return item.status === "recovered";
      return true;
    });
  }, [state, query, filter]);

  if (loading) return <div className="sam-page"><PageSkeleton label="Searching relevant emails" /></div>;
  if (signedOut || !state) return <SignedOut />;

  return (
    <AppShell actionCount={state.ledger.needsInput} hindi={state.user.language === "hi"} language={state.user.language}>
      <div className="sam-sections">
        <div>
          <h1 className="type-h1" style={{ margin: 0 }}>
            {t(state.user.language, "discover")}
          </h1>
          <p className="type-body-md" style={{ color: "var(--muted)" }}>
            {t(state.user.language, "discoverLead")}
          </p>
          <p className="type-body-md" style={{ color: "var(--muted)" }}>
            {t(state.user.language, "mailLead")}
          </p>
        </div>
        {!state.connection ? (
          <Alert tone="warning" title="Connect a mailbox first">
            Discovery starts after a mailbox is connected.
          </Alert>
        ) : null}
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ minWidth: 240, flex: 1 }}>
            <TextInput aria-label="Search claims" placeholder="Search" value={query} onChange={(event) => setQuery(event.target.value)} />
          </div>
          {[
            ["all", "All"],
            ["active", "Active"],
            ["needs", "Needs input"],
            ["recovered", "Recovered"],
          ].map(([value, label]) => (
            <Button key={value} type="button" variant={filter === value ? "primary" : "secondary"} size="sm" onClick={() => setFilter(value)}>
              {label}
            </Button>
          ))}
          <Button
            type="button"
            variant="secondary"
            disabled={busy || !state.connection}
            onClick={async () => {
              setBusy(true);
              setCheckError("");
              setMessage(t(state.user.language, "checkingMail"));
              try {
                const next = await postJson("/api/discovery/run");
                setState(next);
                setMessage(next.mailCheck?.summary ?? "Discovery finished");
              } catch (err) {
                setMessage("");
                setCheckError(err instanceof Error ? err.message : "Could not check for new mail.");
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? t(state.user.language, "checkingMail") : t(state.user.language, "checkMail")}
          </Button>
        </div>
        {message ? <p className="type-caption">{message}</p> : null}
        {checkError ? (
          <Alert tone="danger" title="Could not check for new mail">
            {checkError}
          </Alert>
        ) : null}
        {claims.length === 0 ? (
          <EmptyState title="No results found" description="Try a different search or filter." action={<Button type="button" variant="secondary" onClick={() => { setQuery(""); setFilter("all"); }}>Clear filters</Button>} />
        ) : (
          <ClaimTable claims={claims} language={state.user.language} />
        )}
      </div>
    </AppShell>
  );
}
