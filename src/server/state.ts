import { sql } from "@/lib/db";
import type { ViewerUser } from "@/server/viewer";

export async function loadState(user: ViewerUser) {
  const fresh = (await sql<ViewerUser>("select * from users where id = $1", [user.id]))[0] ?? user;
  const connections = await sql<{ provider: string; status: string; account_label: string; scopes: string }>(
    "select provider, status, account_label, scopes from connections where user_id = $1 order by created_at desc",
    [user.id],
  );
  const cases = await sql<Record<string, unknown>>("select * from cases where user_id = $1 order by priority desc, created_at asc", [user.id]);
  const requests = await sql<Record<string, unknown>>(
    `select human_requests.*, cases.organisation, cases.potential_recovery, cases.case_ref, cases.original_amount
     from human_requests join cases on cases.id = human_requests.case_id
     where human_requests.user_id = $1 and human_requests.status = 'open'
     order by human_requests.created_at asc`,
    [user.id],
  );
  const events = await sql<Record<string, unknown>>(
    `select case_events.*, cases.organisation, cases.case_ref from case_events
     join cases on cases.id = case_events.case_id
     where case_events.user_id = $1 order by case_events.created_at desc limit 80`,
    [user.id],
  );
  const communications = await sql<Record<string, unknown>>(
    "select * from communications where user_id = $1 order by created_at desc",
    [user.id],
  );
  const recoveries = await sql<{ amount: string | number }>("select amount from recoveries where user_id = $1", [user.id]);
  const potential = cases
    .filter((item) => !["recovered", "already_resolved", "closed"].includes(String(item.status)))
    .reduce((sum, item) => sum + Number(item.potential_recovery ?? 0), 0);
  const recovered = recoveries.reduce((sum, item) => sum + Number(item.amount ?? 0), 0);
  const active = cases.filter((item) => !["recovered", "already_resolved", "closed", "unsuccessful"].includes(String(item.status))).length;
  const connected = connections.find((item) => item.status === "connected") ?? null;
  return {
    user: {
      displayName: fresh.display_name,
      email: fresh.email,
      language: fresh.language,
      autonomyMode: fresh.autonomy_mode,
      notifications: Number(fresh.notifications) === 1,
      outreachStopped: Number(fresh.outreach_stopped) === 1,
    },
    connection: connected,
    gmailConfigured: Boolean(process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim()),
    modelConfigured: Boolean(process.env.OPENAI_API_KEY?.trim()),
    cases: cases.map(normalizeCase),
    requests: requests.map((item) => ({
      ...item,
      options: JSON.parse(String(item.options ?? "[]")) as string[],
      amount: Number(item.potential_recovery ?? item.original_amount ?? 0),
      organisation: item.organisation,
      case_ref: item.case_ref,
    })),
    events,
    communications,
    ledger: {
      potential,
      recovered,
      active,
      recoveredCount: recoveries.length,
      needsInput: requests.length,
    },
  };
}

function normalizeCase(item: Record<string, unknown>) {
  return {
    ...item,
    original_amount: Number(item.original_amount ?? 0),
    potential_recovery: Number(item.potential_recovery ?? 0),
    confirmed_recovery: Number(item.confirmed_recovery ?? 0),
    escalation_level: Number(item.escalation_level ?? 1),
    paused: Number(item.paused ?? 0),
  };
}

export async function loadCase(user: ViewerUser, caseId: string) {
  const rows = await sql<Record<string, unknown>>("select * from cases where id = $1 and user_id = $2", [caseId, user.id]);
  if (!rows[0]) return null;
  const evidence = await sql<Record<string, unknown>>("select * from evidence where case_id = $1 and user_id = $2 order by created_at asc", [
    caseId,
    user.id,
  ]);
  const events = await sql<Record<string, unknown>>("select * from case_events where case_id = $1 and user_id = $2 order by created_at asc", [
    caseId,
    user.id,
  ]);
  const communications = await sql<Record<string, unknown>>(
    "select * from communications where case_id = $1 and user_id = $2 order by created_at asc",
    [caseId, user.id],
  );
  const plans = await sql<Record<string, unknown>>("select * from recovery_plans where case_id = $1 and user_id = $2 order by version desc", [
    caseId,
    user.id,
  ]);
  const requests = await sql<Record<string, unknown>>(
    "select * from human_requests where case_id = $1 and user_id = $2 and status = 'open' order by created_at asc",
    [caseId, user.id],
  );
  const plan = plans[0]
    ? { ...plans[0], steps: JSON.parse(String(plans[0].steps ?? "[]")) as { day: string; action: string }[] }
    : null;
  const dossiers = await sql<Record<string, unknown>>(
    "select id, version, status, channel, summary, body, created_at from escalation_dossiers where case_id = $1 and user_id = $2 order by version desc limit 1",
    [caseId, user.id],
  );
  return {
    case: normalizeCase(rows[0]),
    evidence,
    events,
    communications,
    plan,
    dossier: dossiers[0] ?? null,
    requests: requests.map((item) => ({
      ...item,
      options: JSON.parse(String(item.options ?? "[]")) as string[],
      amount: Number(rows[0].potential_recovery ?? 0),
      organisation: rows[0].organisation,
      case_ref: rows[0].case_ref,
    })),
  };
}
