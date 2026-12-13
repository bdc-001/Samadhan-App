"use client";

import { AppShell } from "@/components/layout/app-shell";
import { SignedOut } from "@/components/layout/signed-out";
import { useAppState } from "@/components/app-data";
import { Alert } from "@/components/ui/alert";
import { ClaimTable } from "@/components/samadhan/claim-row";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import { t } from "@/lib/copy";

export function CasesPage() {
  const { state, loading, signedOut } = useAppState();
  if (loading) return <div className="sam-page"><PageSkeleton label="Loading claims" /></div>;
  if (signedOut || !state) return <SignedOut />;
  return (
    <AppShell actionCount={state.ledger.needsInput} hindi={state.user.language === "hi"} language={state.user.language}>
      <div className="sam-sections">
        <h1 className="type-h1" style={{ margin: 0 }}>
          {t(state.user.language, "cases")}
        </h1>
        {state.connection?.provider.startsWith("demo") ? (
          <Alert tone="info" title={t(state.user.language, "sampleTitle")}>
            {t(state.user.language, "sampleBody")}
          </Alert>
        ) : null}
        {state.cases.length === 0 ? (
          <EmptyState title="No cases yet" description="Connect a mailbox to discover potential recoveries." action={<Link href="/overview">Go to overview</Link>} />
        ) : (
          <ClaimTable claims={state.cases} language={state.user.language} />
        )}
      </div>
    </AppShell>
  );
}
