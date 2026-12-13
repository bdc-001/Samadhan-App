"use client";

import { useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { postJson, useAppState } from "@/components/app-data";
import { HumanRequest } from "@/components/samadhan/human-request";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";

export function ActionsPage() {
  const { state, loading, setState } = useAppState();
  const [busy, setBusy] = useState(false);
  if (loading || !state) return <div className="sam-page"><PageSkeleton label="Loading requests" /></div>;
  return (
    <AppShell actionCount={state.ledger.needsInput} hindi={state.user.language === "hi"}>
      <div className="sam-sections">
        <h1 className="type-h1" style={{ margin: 0 }}>
          Action centre
        </h1>
        {state.requests.length === 0 ? (
          <EmptyState title="You're all caught up" description="No questions, documents, or approvals are waiting." />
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
        <Button type="button" variant="tertiary" onClick={() => void fetch("/api/state").then((response) => response.json()).then(setState)}>
          Refresh requests
        </Button>
      </div>
    </AppShell>
  );
}
