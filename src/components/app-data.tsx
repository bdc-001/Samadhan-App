"use client";

import { useCallback, useEffect, useState } from "react";

export type AppState = {
  user: {
    displayName: string;
    email: string;
    language: string;
    autonomyMode: string;
    notifications: boolean;
    outreachStopped: boolean;
    plan?: string;
  };
  connection: { provider: string; status: string; account_label: string; scopes: string } | null;
  channels?: Array<{ provider: string; account_label: string }>;
  gmailConfigured: boolean;
  modelConfigured: boolean;
  cases: Array<{
    id: string;
    case_ref: string;
    organisation: string;
    issue: string;
    status: string;
    category: string;
    transaction_id: string;
    potential_recovery: number;
    confirmed_recovery: number;
    next_action_label: string | null;
    eligibility: string;
  }>;
  requests: Array<{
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
  }>;
  events: Array<{
    id: string;
    title: string;
    detail: string;
    actor: string;
    created_at: string;
    organisation?: string;
    case_ref?: string;
  }>;
  communications: Array<{
    id: string;
    direction: string;
    subject: string;
    body: string;
    recipient: string;
    status: string;
    created_at: string;
    case_id: string;
  }>;
  scheduled?: Array<{
    id: string;
    case_id: string;
    action: string;
    status: string;
    run_at: string;
    organisation: string;
    case_ref: string;
    case_status: string;
    due: boolean;
  }>;
  demoNow?: string | null;
  household?: {
    plan: string;
    name: string;
    members: Array<{ id: string; displayName: string }>;
    shared: Array<{ id: string; caseRef: string; organisation: string; status: string; amount: number }>;
    hiddenCount: number;
  };
  notifications?: Array<{ id: string; kind: string; title: string; body: string; read: boolean; created_at: string }>;
  mailCheck?: { summary: string; added: number; updated: number; created: number; ignored: number };
  ledger: { potential: number; recovered: number; active: number; recoveredCount: number; needsInput: number };
};

async function readState(response: Response) {
  if (response.status === 401) return { state: null, signedOut: true, error: "" };
  if (!response.ok) return { state: null, signedOut: false, error: "Samadhan could not load your cases." };
  return { state: (await response.json()) as AppState, signedOut: false, error: "" };
}

export function useAppState() {
  const [state, setState] = useState<AppState | null>(null);
  const [error, setError] = useState("");
  const [signedOut, setSignedOut] = useState(false);
  const [loading, setLoading] = useState(true);

  const apply = useCallback((result: { state: AppState | null; signedOut: boolean; error: string }) => {
    setState(result.state);
    setSignedOut(result.signedOut);
    setError(result.error);
    setLoading(false);
  }, []);

  const refresh = useCallback(async () => {
    apply(await readState(await fetch("/api/state")));
  }, [apply]);

  useEffect(() => {
    let active = true;
    fetch("/api/state")
      .then((response) => readState(response))
      .then((result) => {
        if (active) apply(result);
      })
      .catch(() => {
        if (!active) return;
        apply({ state: null, signedOut: false, error: "Samadhan could not load your cases." });
      });
    return () => {
      active = false;
    };
  }, [apply]);

  return { state, error, signedOut, loading, refresh, setState };
}

export async function postJson(url: string, body?: unknown) {
  const response = await fetch(url, {
    method: "POST",
    headers: body ? { "content-type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const payload = await response.json().catch(() => ({}));
  if (response.status === 401 || payload.error === "unauthorized") {
    throw new Error("Sign in to open your recovery ledger.");
  }
  if (!response.ok) throw new Error(payload.error ?? "The request could not be completed.");
  return payload;
}
