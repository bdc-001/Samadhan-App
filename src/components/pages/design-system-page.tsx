"use client";

import { SamadhanLogo, SamadhanMark } from "@/components/brand/logo";
import { RecoveryLedger } from "@/components/samadhan/recovery-ledger";
import { CaseJournal } from "@/components/samadhan/case-journal";
import { HumanRequest } from "@/components/samadhan/human-request";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, TextArea, TextInput } from "@/components/ui/field";
import { StatusTag } from "@/components/ui/status";
import { Skeleton } from "@/components/ui/skeleton";

const statuses = [
  "discovered",
  "investigating",
  "needs_input",
  "ready_for_approval",
  "recovery_in_progress",
  "awaiting_response",
  "escalated",
  "refund_initiated",
  "recovered",
  "unsuccessful",
  "paused",
];

export function DesignSystemPage() {
  return (
    <main className="sam-page sam-sections">
      <SamadhanLogo size={48} />
      <h1 className="type-h1">Design system</h1>
      <section className="sam-card" style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
        <SamadhanMark size={32} />
        <SamadhanMark size={48} variant="monochrome" />
        <div style={{ background: "var(--secondary)", padding: 12, borderRadius: 8 }}>
          <SamadhanLogo size={32} variant="reversed" />
        </div>
      </section>
      <section className="sam-card" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <Button>Pursue claim</Button>
        <Button variant="secondary">View evidence</Button>
        <Button variant="tertiary">Learn more</Button>
        <Button variant="destructive">Delete case</Button>
        <Button disabled>Unavailable</Button>
        <Button size="sm">Small</Button>
        <Button size="lg">Large</Button>
      </section>
      <section className="sam-card sam-stack">
        <Field label="Transaction reference" hint="You can find this in your payment confirmation.">
          <TextInput placeholder="Enter transaction reference" />
        </Field>
        <Field label="Additional details">
          <TextArea placeholder="Describe anything else we should know" />
        </Field>
      </section>
      <section className="sam-stack">
        <Alert tone="success" title="Your refund has been received.">
          ₹2,499 has been verified and added to your recovered amount.
        </Alert>
        <Alert tone="warning" title="We need one more detail.">
          Please confirm whether this refund reached your bank account.
        </Alert>
        <Alert tone="danger" title="The email couldn't be sent.">
          Your Gmail connection has expired. Reconnect to continue.
        </Alert>
        <Alert tone="info" title="Your agent is investigating.">
          Reviewing the correspondence associated with this claim.
        </Alert>
      </section>
      <section className="sam-card" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {statuses.map((status) => (
          <StatusTag key={status} status={status} />
        ))}
      </section>
      <RecoveryLedger potential={12449} recovered={899} active={3} recoveredCount={1} monitoring="Monitoring connected Gmail" />
      <HumanRequest
        request={{
          id: "demo",
          case_id: "demo",
          question: "Did you receive the promised refund?",
          reason: "Refund receipt cannot be verified from available evidence.",
          input_type: "single_select",
          options: ["not_received", "fully_received", "partially_received", "unsure"],
          organisation: "IndiGo",
          amount: 8450,
          case_ref: "SAM-001",
        }}
        onSubmit={() => undefined}
      />
      <section className="sam-card">
        <CaseJournal
          events={[
            { id: "1", title: "Claim discovered", detail: "Identified from mailbox history.", created_at: "2026-12-13T08:42:00.000Z", actor: "Discovery Agent" },
            { id: "2", title: "Evidence verified", detail: "4 emails and 1 invoice collected.", created_at: "2026-12-13T08:45:00.000Z", actor: "Investigation Agent" },
          ]}
          nextAction="Follow up on 16 December"
          nextActionAt="2026-12-16T10:00:00+05:30"
        />
      </section>
      <EmptyState title="You're all caught up" description="No active claims right now." />
      <section className="sam-card sam-stack">
        <Skeleton height={16} width="40%" />
        <Skeleton height={56} />
      </section>
    </main>
  );
}
