"use client";

import { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { SignedOut } from "@/components/layout/signed-out";
import { postJson } from "@/components/app-data";
import { CaseJournal } from "@/components/samadhan/case-journal";
import { EvidencePreview } from "@/components/samadhan/evidence-preview";
import { FileUpload } from "@/components/samadhan/file-upload";
import { HumanRequest } from "@/components/samadhan/human-request";
import { RecoveryPlan } from "@/components/samadhan/recovery-plan";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Money, formatWhen } from "@/components/ui/money";
import { PageSkeleton } from "@/components/ui/skeleton";
import { StatusTag } from "@/components/ui/status";
import { Checkbox } from "@/components/ui/checkbox";

type Detail = {
  case: {
    id: string;
    case_ref: string;
    organisation: string;
    issue: string;
    status: string;
    transaction_id: string;
    potential_recovery: number;
    confirmed_recovery: number;
    original_amount: number;
    next_action_label: string | null;
    next_action_at: string | null;
    escalation_level: number;
    current_objective: string;
    receipt_status: string;
  };
  evidence: { id: string; field: string; value: string; source_message_id: string; verification_status: string }[];
  events: { id: string; title: string; detail: string; created_at: string; actor: string }[];
  communications: { id: string; direction: string; subject: string; body: string; recipient: string; created_at: string; status: string }[];
  plan: { objective: string; escalation_level: number; steps: { day: string; action: string }[] } | null;
  requests: {
    id: string;
    case_id: string;
    question: string;
    reason: string;
    input_type: string;
    options: string[];
    organisation?: string;
    amount?: number;
    case_ref?: string;
    request_type: string;
    resume_workflow: string;
  }[];
  dossier: { id: string; version: number; summary: string; body: string; created_at: string; filing_status?: string } | null;
};

export function CaseDetailPage({ caseId }: { caseId: string }) {
  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState("");
  const [signedOut, setSignedOut] = useState(false);
  const [tab, setTab] = useState<"journal" | "evidence" | "outreach">("journal");
  const [authorised, setAuthorised] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const response = await fetch(`/api/cases/${caseId}`);
    if (response.status === 401) {
      setSignedOut(true);
      return;
    }
    if (!response.ok) {
      setError("This case could not be loaded.");
      return;
    }
    setDetail((await response.json()) as Detail);
  }, [caseId]);

  useEffect(() => {
    let active = true;
    fetch(`/api/cases/${caseId}`)
      .then(async (response) => {
        if (response.status === 401) {
          setSignedOut(true);
          return null;
        }
        if (!response.ok) throw new Error("load");
        return (await response.json()) as Detail;
      })
      .then((payload) => {
        if (active && payload) setDetail(payload);
      })
      .catch(() => {
        if (active) setError("This case could not be loaded.");
      });
    return () => {
      active = false;
    };
  }, [caseId]);

  if (signedOut) return <SignedOut />;

  if (!detail && !error) {
    return (
      <AppShell>
        <PageSkeleton label="Loading case journal" />
      </AppShell>
    );
  }

  if (!detail) {
    return (
      <AppShell>
        <Alert tone="danger" title="Case unavailable">
          {error}
        </Alert>
      </AppShell>
    );
  }

  const current = detail.case;
  const request = detail.requests.find((item) => item.request_type !== "authorisation");
  const escalationRequest = detail.requests.find((item) => item.resume_workflow === "escalation");
  const followUpRequest = detail.requests.find((item) => item.resume_workflow === "followup");

  return (
    <AppShell>
      <div className="sam-sections">
        <div>
          <p className="type-caption" style={{ color: "var(--muted)", margin: 0 }}>
            {current.case_ref} · {current.transaction_id}
          </p>
          <h1 className="type-h1" style={{ margin: "4px 0" }}>
            {current.organisation}
          </h1>
          <p className="type-body-md" style={{ margin: 0 }}>
            {current.issue}
          </p>
          <div style={{ display: "flex", gap: 12, alignItems: "center", marginTop: 12 }}>
            <StatusTag status={current.status} />
            <Money amount={current.status === "recovered" ? current.confirmed_recovery : current.potential_recovery} size={24} />
          </div>
        </div>

        {request && request.request_type !== "authorisation" ? (
          <HumanRequest
            request={request}
            busy={busy}
            onSubmit={async (value) => {
              setBusy(true);
              try {
                await postJson(`/api/requests/${request.id}`, { response: value });
                await load();
              } catch (err) {
                setError(err instanceof Error ? err.message : "Could not save the response.");
              } finally {
                setBusy(false);
              }
            }}
          />
        ) : null}

        {current.status === "ready_for_approval" ? (
          <section className="sam-card">
            <h2 className="type-h3" style={{ marginTop: 0 }}>
              Approve recovery plan
            </h2>
            <p className="type-body-md">Allow Samadhan to pursue this refund on your behalf.</p>
            <p className="type-body-md">
              {current.organisation} · <Money amount={current.potential_recovery} />
            </p>
            <ul className="type-body-md">
              <li>Contact verified customer support channels</li>
              <li>Send routine follow-up emails</li>
              <li>Monitor responses and update your case</li>
            </ul>
            <p className="type-body-md">Formal escalations and settlement offers will still require your approval.</p>
            <label style={{ display: "flex", gap: 8, alignItems: "center", minHeight: 44 }}>
              <Checkbox checked={authorised} onCheckedChange={(value) => setAuthorised(value === true)} />
              I authorise this recovery plan.
            </label>
            <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
              <Button
                type="button"
                disabled={!authorised || busy}
                onClick={async () => {
                  setBusy(true);
                  setError("");
                  try {
                    setDetail((await postJson(`/api/cases/${caseId}/approve`, { authorised: true })) as Detail);
                  } catch (err) {
                    setError(err instanceof Error ? err.message : "Approval failed.");
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                {busy ? "Preparing claim..." : "Approve plan"}
              </Button>
            </div>
          </section>
        ) : null}

        {followUpRequest ? (
          <HumanRequest
            request={followUpRequest}
            busy={busy}
            onSubmit={async (value) => {
              setBusy(true);
              setError("");
              try {
                await postJson(`/api/requests/${followUpRequest.id}`, { response: value });
                await load();
              } catch (err) {
                setError(err instanceof Error ? err.message : "Could not save the response.");
              } finally {
                setBusy(false);
              }
            }}
          />
        ) : null}

        {escalationRequest ? (
          <HumanRequest
            request={escalationRequest}
            busy={busy}
            onSubmit={async (value) => {
              setBusy(true);
              setError("");
              try {
                await postJson(`/api/requests/${escalationRequest.id}`, { response: value });
                await load();
              } catch (err) {
                setError(err instanceof Error ? err.message : "Could not save the response.");
              } finally {
                setBusy(false);
              }
            }}
          />
        ) : null}

        {detail.dossier ? (
          <section className="sam-card">
            <p className="type-overline" style={{ margin: 0, color: "var(--tertiary)" }}>
              Grievance dossier
            </p>
            <h2 className="type-h3" style={{ marginTop: 8 }}>
              {detail.dossier.filing_status === "recorded" ? "Recorded here. Not filed." : "Prepared, not filed"}
            </h2>
            <p className="type-body-md">{detail.dossier.summary}</p>
            <pre style={{ whiteSpace: "pre-wrap", fontFamily: "inherit", fontSize: 14, lineHeight: "22px" }}>{detail.dossier.body}</pre>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                const blob = new Blob([detail.dossier?.body ?? ""], { type: "text/plain" });
                const url = URL.createObjectURL(blob);
                const link = document.createElement("a");
                link.href = url;
                link.download = `${current.case_ref}-dossier.txt`;
                link.click();
                URL.revokeObjectURL(url);
              }}
            >
              Download dossier
            </Button>
            {detail.dossier.filing_status !== "recorded" ? (
              <Button type="button" variant="secondary" style={{ marginLeft: 8 }} onClick={() => void postJson(`/api/cases/${caseId}/filing`).then((payload) => setDetail(payload as Detail))}>
                Record filing pack
              </Button>
            ) : null}
          </section>
        ) : null}

        {detail.plan ? (
          <RecoveryPlan
            objective={detail.plan.objective}
            level={Math.max(detail.plan.escalation_level, current.escalation_level)}
            steps={detail.plan.steps}
          />
        ) : null}

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {(["journal", "evidence", "outreach"] as const).map((item) => (
            <Button key={item} type="button" variant={tab === item ? "primary" : "secondary"} size="sm" onClick={() => setTab(item)}>
              {item === "journal" ? "Journal" : item === "evidence" ? "Evidence" : "Outreach"}
            </Button>
          ))}
        </div>

        {tab === "journal" ? (
          <section className="sam-card">
            <CaseJournal events={detail.events} nextAction={current.next_action_label} nextActionAt={current.next_action_at} />
          </section>
        ) : null}
        {tab === "evidence" ? (
          <section className="sam-stack">
            <EvidencePreview items={detail.evidence} />
            <FileUpload caseId={caseId} onUploaded={() => void load()} />
          </section>
        ) : null}
        {tab === "outreach" ? (
          <section className="sam-stack">
            {detail.communications.length === 0 ? (
              <p className="type-body-md" style={{ color: "var(--muted)" }}>
                No messages have been recorded for this case.
              </p>
            ) : (
              detail.communications.map((item) => (
                <article key={item.id} className="sam-card">
                  <p className="type-label" style={{ margin: 0 }}>
                    {item.direction === "outbound" ? "Sent" : "Received"} · {formatWhen(item.created_at)}
                  </p>
                  <h3 className="type-h4">{item.subject}</h3>
                  <p className="type-caption" style={{ color: "var(--muted)" }}>
                    {item.direction === "outbound" ? item.recipient : current.organisation} ·{" "}
                    {item.status === "recorded" ? "Recorded for demonstration" : "Received"}
                  </p>
                  <pre style={{ whiteSpace: "pre-wrap", fontFamily: "inherit", fontSize: 14, lineHeight: "22px" }}>{item.body}</pre>
                </article>
              ))
            )}
          </section>
        ) : null}

        {error ? (
          <Alert tone="danger" title="Action failed">
            {error}
          </Alert>
        ) : null}

        {!["recovered", "already_resolved", "closed"].includes(current.status) ? (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button type="button" variant="secondary" onClick={() => void postJson(`/api/cases/${caseId}/pause`, { paused: current.status !== "paused" }).then(() => load())}>
            {current.status === "paused" ? "Resume recovery" : "Pause recovery"}
          </Button>
          <Button type="button" variant="secondary" onClick={() => void postJson(`/api/cases/${caseId}/pause`, { revoke: true }).then(() => load())}>
            Revoke mandate
          </Button>
          {current.status === "awaiting_response" ? (
            <>
              <Button type="button" variant="secondary" onClick={() => void postJson(`/api/cases/${caseId}/simulate`, { kind: "approved" }).then((payload) => setDetail(payload as Detail))}>
                Record a demonstration approval
              </Button>
              <Button type="button" variant="secondary" onClick={() => void postJson(`/api/cases/${caseId}/simulate`, { kind: "rejected" }).then((payload) => setDetail(payload as Detail))}>
                Record a rejection
              </Button>
              <Button type="button" variant="secondary" onClick={() => void postJson(`/api/cases/${caseId}/advance`).then((payload) => setDetail(payload as Detail))}>
                Advance scheduled action
              </Button>
            </>
          ) : null}
          {!detail.dossier && !escalationRequest ? (
            <Button type="button" variant="secondary" onClick={() => void postJson(`/api/cases/${caseId}/escalate`).then((payload) => setDetail(payload as Detail))}>
              Prepare grievance dossier
            </Button>
          ) : null}
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setError("");
              void postJson("/api/household", { action: "share", caseId })
                .then(() => load())
                .catch((err: unknown) => setError(err instanceof Error ? err.message : "The case could not be shared."));
            }}
          >
            Share with household
          </Button>
          {current.status === "awaiting_response" || current.status === "refund_initiated" ? (
            <>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setError("");
                  void postJson(`/api/cases/${caseId}/channel`, { channel: "whatsapp" })
                    .then((payload) => setDetail(payload as Detail))
                    .catch((err: unknown) => setError(err instanceof Error ? err.message : "The note could not be recorded."));
                }}
              >
                Record WhatsApp note
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setError("");
                  void postJson(`/api/cases/${caseId}/channel`, { channel: "outlook" })
                    .then((payload) => setDetail(payload as Detail))
                    .catch((err: unknown) => setError(err instanceof Error ? err.message : "The note could not be recorded."));
                }}
              >
                Record Outlook note
              </Button>
            </>
          ) : null}
        </div>
        ) : null}
      </div>
    </AppShell>
  );
}
