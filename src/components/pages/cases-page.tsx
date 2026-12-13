"use client";

import { AppShell } from "@/components/layout/app-shell";
import { useAppState } from "@/components/app-data";
import { ClaimTable } from "@/components/samadhan/claim-row";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import { t } from "@/lib/copy";

export function CasesPage() {
  const { state, loading } = useAppState();
  if (loading || !state) return <div className="sam-page"><PageSkeleton label="Loading claims" /></div>;
  return (
    <AppShell actionCount={state.ledger.needsInput} hindi={state.user.language === "hi"} language={state.user.language}>
      <div className="sam-sections">
        <h1 className="type-h1" style={{ margin: 0 }}>
          {t(state.user.language, "cases")}
        </h1>
        {state.cases.length === 0 ? (
          <EmptyState title="No cases yet" description="Connect a mailbox to discover potential recoveries." action={<Link href="/overview">Go to overview</Link>} />
        ) : (
          <ClaimTable claims={state.cases} language={state.user.language} />
        )}
      </div>
    </AppShell>
  );
}
