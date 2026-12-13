import assert from "node:assert/strict";
import test from "node:test";
import { newId, nowIso, sql } from "../lib/db";
import { advanceDemoClock, answerRequest, approveCase, checkNewMail, connectDemoMailbox } from "./engine";
import { classifyIncoming, laterDemoMail } from "./mailbox";
import type { ViewerUser } from "./viewer";

async function makeUser(): Promise<ViewerUser> {
  const user: ViewerUser = {
    id: newId("usr"),
    viewer_sub: newId("sub"),
    display_name: "Asha",
    email: "asha@example.com",
    language: "en",
    autonomy_mode: "assisted",
    notifications: 1,
    outreach_stopped: 0,
  };
  await sql(
    `insert into users (id, viewer_sub, display_name, email, language, autonomy_mode, notifications, outreach_stopped, created_at)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [user.id, user.viewer_sub, user.display_name, user.email, user.language, user.autonomy_mode, user.notifications, user.outreach_stopped, nowIso()],
  );
  return user;
}

test("later demonstration mail classifies processed refunds and ignores instructions", () => {
  const later = laterDemoMail();
  const processed = later.find((message) => message.message_id === "msg_amazon_later_processed");
  const injection = later.find((message) => message.message_id === "msg_later_injection");
  assert.equal(classifyIncoming(processed?.body ?? ""), "processed");
  assert.equal(classifyIncoming(injection?.body ?? ""), "injection");
});

test("later mail updates an open case without recording recovery", async () => {
  const user = await makeUser();
  await connectDemoMailbox(user);
  const before = await sql<{ id: string; status: string; confirmed_recovery: string | number }>(
    "select id, status, confirmed_recovery from cases where user_id = $1 and transaction_id = $2",
    [user.id, "402-1182931"],
  );
  assert.ok(before[0]);
  const result = await checkNewMail(user);
  assert.ok(result.added >= 5);
  assert.ok(result.updated >= 1);
  assert.ok(result.created >= 1);
  assert.ok(result.ignored >= 1);

  const amazon = await sql<{ status: string; confirmed_recovery: string | number; potential_recovery: string | number }>(
    "select status, confirmed_recovery, potential_recovery from cases where id = $1",
    [before[0].id],
  );
  assert.equal(amazon[0]?.status, "refund_initiated");
  assert.equal(Number(amazon[0]?.confirmed_recovery ?? 0), 0);
  const question = await sql<{ question: string }>(
    "select question from human_requests where case_id = $1 and status = 'open' and request_type = 'confirmation'",
    [before[0].id],
  );
  assert.match(question[0]?.question ?? "", /processed/);

  const recoveries = await sql<{ n: string }>("select count(*)::text as n from recoveries where case_id = $1", [before[0].id]);
  assert.equal(Number(recoveries[0]?.n ?? 0), 0);

  const trip = await sql<{ organisation: string; status: string }>(
    "select organisation, status from cases where user_id = $1 and transaction_id = $2",
    [user.id, "MMT-55102"],
  );
  assert.equal(trip[0]?.organisation, "MakeMyTrip");
  assert.equal(trip[0]?.status, "needs_input");

  const ignored = await sql<{ action: string }>("select action from audit_logs where user_id = $1 and action = $2", [
    user.id,
    "prompt_injection_ignored",
  ]);
  assert.ok(ignored.length > 0);

  const outbound = await sql<{ n: string }>(
    "select count(*)::text as n from communications where user_id = $1 and direction = 'outbound'",
    [user.id],
  );
  assert.equal(Number(outbound[0]?.n ?? 0), 0);

  const again = await checkNewMail(user);
  assert.equal(again.added, 0);
});

test("advancing the demonstration clock asks before a due follow-up", async () => {
  const user = await makeUser();
  await connectDemoMailbox(user);
  const indigo = await sql<{ id: string }>("select id from cases where user_id = $1 and transaction_id = $2", [user.id, "BOOKING-98271"]);
  assert.ok(indigo[0]);
  const request = await sql<{ id: string }>(
    "select id from human_requests where case_id = $1 and status = 'open' and request_type = 'confirmation'",
    [indigo[0].id],
  );
  assert.ok(request[0]);
  await answerRequest(user, request[0].id, "not_received");
  await approveCase(user, indigo[0].id, true);

  const scheduled = await sql<{ status: string }>("select status from action_queue where case_id = $1 and status = 'scheduled'", [indigo[0].id]);
  assert.equal(scheduled.length, 1);

  await advanceDemoClock(user, 3);
  const followUp = await sql<{ question: string }>(
    "select question from human_requests where case_id = $1 and status = 'open' and resume_workflow = 'followup'",
    [indigo[0].id],
  );
  assert.equal(followUp.length, 1);

  const sent = await sql<{ n: string }>(
    "select count(*)::text as n from communications where case_id = $1 and direction = 'outbound'",
    [indigo[0].id],
  );
  assert.equal(Number(sent[0]?.n ?? 0), 1);
});
