import assert from "node:assert/strict";
import test from "node:test";
import { newId, nowIso, sql } from "../lib/db";
import { answerFollowUpOrSettlement, answerRequest, approveCase, connectDemoMailbox, connectDemonstrationChannel, recordDemonstrationChannel, recordFilingPack, requestEscalation } from "./engine";
import { addHouseholdMember, householdSummary, setPlan, shareCaseWithHousehold } from "./household";
import { loadCase } from "./state";
import type { ViewerUser } from "./viewer";

async function makeUser(name: string): Promise<ViewerUser> {
  const user: ViewerUser = {
    id: newId("usr"),
    viewer_sub: newId("sub"),
    display_name: name,
    email: `${name.toLowerCase()}@example.com`,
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

test("household sharing shows only the chosen case and sends no invitation", async () => {
  const owner = await makeUser("Owner");
  const other = await makeUser("Other");
  await connectDemoMailbox(owner);
  const cases = await sql<{ id: string; transaction_id: string }>("select id, transaction_id from cases where user_id = $1", [owner.id]);
  const shared = cases.find((item) => item.transaction_id === "BOOKING-98271");
  const hidden = cases.find((item) => item.transaction_id !== "BOOKING-98271");
  assert.ok(shared && hidden);
  await assert.rejects(() => addHouseholdMember(owner, "Amina"), /No payment is collected/);
  await setPlan(owner, "household");
  await addHouseholdMember(owner, "Amina");
  await shareCaseWithHousehold(owner, shared.id);
  await assert.rejects(() => shareCaseWithHousehold(other, shared.id), /Case not found/);
  const view = await householdSummary(owner.id);
  assert.deepEqual(
    view.shared.map((item) => item.id),
    [shared.id],
  );
  assert.equal(view.hiddenCount > 0, true);
  assert.equal(await loadCase(other, shared.id), null);
  const notes = await sql<{ body: string }>("select body from app_notifications where user_id = $1", [owner.id]);
  assert.equal(notes.some((item) => /No email was sent/.test(item.body)), true);
});

test("channel notes and filing packs stay inside Samadhan", async () => {
  const user = await makeUser("Channel");
  await connectDemoMailbox(user);
  await connectDemonstrationChannel(user, "outlook");
  await connectDemonstrationChannel(user, "whatsapp");
  const irctc = await sql<{ id: string }>("select id from cases where user_id = $1 and transaction_id = $2", [user.id, "IRCTC-44190"]);
  const phonepe = await sql<{ id: string }>("select id from cases where user_id = $1 and transaction_id = $2", [user.id, "PP-77821"]);
  const indigo = await sql<{ id: string }>("select id from cases where user_id = $1 and organisation = 'IndiGo'", [user.id]);
  assert.ok(irctc[0] && phonepe[0] && indigo[0]);
  await assert.rejects(() => recordDemonstrationChannel(user, indigo[0].id, "whatsapp"), /Approve the recovery plan/);
  const request = await sql<{ id: string }>("select id from human_requests where case_id = $1 and request_type = 'confirmation' and status = 'open'", [indigo[0].id]);
  await answerRequest(user, request[0].id, "not_received");
  await approveCase(user, indigo[0].id, true);
  await recordDemonstrationChannel(user, indigo[0].id, "whatsapp");
  await recordDemonstrationChannel(user, indigo[0].id, "outlook");
  const recorded = await sql<{ recipient: string; status: string; channel: string }>(
    "select recipient, status, channel from communications where case_id = $1 and direction = 'outbound' order by created_at asc",
    [indigo[0].id],
  );
  assert.deepEqual(
    recorded.map((item) => item.recipient),
    ["demo-merchant@samadhan.local", "demo-merchant-whatsapp", "demo-merchant-outlook@samadhan.local"],
  );
  assert.equal(recorded.every((item) => item.status === "recorded"), true);
  await requestEscalation(user, indigo[0].id);
  const escalation = await sql<{ id: string }>(
    "select id from human_requests where case_id = $1 and resume_workflow = 'escalation' and status = 'open'",
    [indigo[0].id],
  );
  await answerFollowUpOrSettlement(user, escalation[0].id, "approve");
  await recordFilingPack(user, indigo[0].id);
  const dossier = await sql<{ filing_status: string; body: string }>(
    "select filing_status, body from escalation_dossiers where case_id = $1",
    [indigo[0].id],
  );
  assert.equal(dossier[0]?.filing_status, "recorded");
  assert.match(dossier[0]?.body ?? "", /not submitted/i);
});

test("a warranty question asks for a document", async () => {
  const user = await makeUser("Warranty");
  await connectDemoMailbox(user);
  const brand = await sql<{ id: string }>("select id from cases where user_id = $1 and organisation = 'Brand Service'", [user.id]);
  const request = await sql<{ options: string; question: string }>("select options, question from human_requests where case_id = $1", [brand[0].id]);
  assert.match(request[0].question, /documents/i);
  assert.deepEqual(JSON.parse(request[0].options), ["document_added", "document_missing"]);
});
