import assert from "node:assert/strict";
import test from "node:test";
import { newId, nowIso, sql } from "../lib/db";
import { answerRequest, approveCase, connectDemoMailbox, sendOutreach } from "./engine";
import { authorizationUrl, consumeOAuthState, createOAuthState, encryptSecret, gmailScopes, importGmailMessages } from "./gmail";
import { demoMailbox, isSyntheticMail, syntheticMailOnly } from "./mailbox";
import { loadCase, loadState } from "./state";
import type { ViewerUser } from "./viewer";
import type { MailMessage } from "./mailbox";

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

test("Gmail authorisation requests read access and never send access", () => {
  assert.deepEqual(gmailScopes(), ["https://www.googleapis.com/auth/gmail.readonly"]);
  const url = authorizationUrl("https://samadhan.example/api/gmail/callback", "abc");
  assert.match(url, /gmail\.readonly/);
  assert.doesNotMatch(url, /gmail\.send/);
});

test("mailbox imports keep synthetic mail and drop a live message", () => {
  const live: MailMessage = {
    message_id: "live_1",
    thread_id: "live",
    folder: "inbox",
    sender: "billing@real-merchant.com",
    recipient: "person@gmail.com",
    subject: "Refund pending",
    body: "Your refund of ₹500 is pending.",
    sent_at: nowIso(),
  };
  assert.equal(isSyntheticMail(live), false);
  assert.ok(demoMailbox().every((message) => isSyntheticMail(message)));
  assert.deepEqual(
    syntheticMailOnly([...demoMailbox(), live]).map((message) => message.message_id),
    demoMailbox().map((message) => message.message_id),
  );
});

test("token encryption does not store its key beside the ciphertext", async () => {
  process.env.TOKEN_ENCRYPTION_KEY = "a".repeat(64);
  const sealed = await encryptSecret("refresh-token");
  assert.ok(sealed.length > 0);
  const keys = await sql<{ name: string }>("select name from app_secrets where name = $1", ["token_key"]);
  assert.equal(keys.length, 0);
  delete process.env.TOKEN_ENCRYPTION_KEY;
  await assert.rejects(() => encryptSecret("refresh-token"), /not configured/);
});

test("OAuth callback state is bound to the signed-in user and can be used once", async () => {
  const owner = await makeUser("Owner");
  const other = await makeUser("Other");
  const state = await createOAuthState(owner.id);
  assert.equal(await consumeOAuthState(owner.id, owner.id), false);
  assert.equal(await consumeOAuthState(other.id, state), false);
  assert.equal(await consumeOAuthState(owner.id, state), true);
  assert.equal(await consumeOAuthState(owner.id, state), false);
  assert.equal(await consumeOAuthState(owner.id, null), false);
});

test("import stores synthetic mail and leaves live mail out", async () => {
  const user = await makeUser("Importer");
  const live: MailMessage = {
    message_id: "live_2",
    thread_id: "live",
    folder: "inbox",
    sender: "support@merchant.in",
    recipient: "person@gmail.com",
    subject: "Refund pending",
    body: "Your refund is pending.",
    sent_at: nowIso(),
  };
  await importGmailMessages(user, [demoMailbox()[0], live]);
  const stored = await sql<{ message_id: string }>("select message_id from mailbox_messages where user_id = $1", [user.id]);
  assert.deepEqual(
    stored.map((row) => row.message_id),
    [demoMailbox()[0].message_id],
  );
});

test("one user cannot read another user's case", async () => {
  const first = await makeUser("First");
  const second = await makeUser("Second");
  await connectDemoMailbox(first);
  await connectDemoMailbox(second);
  const owned = await sql<{ id: string }>("select id from cases where user_id = $1 limit 1", [first.id]);
  assert.ok(owned[0]);
  assert.equal(await loadCase(second, owned[0].id), null);
  const visible = await loadState(second);
  assert.equal(
    visible.cases.some((item) => String((item as { id?: string }).id) === owned[0].id),
    false,
  );
  const own = await loadCase(first, owned[0].id);
  assert.ok(own);
});

test("outreach is refused before approval and recovery waits for receipt confirmation", async () => {
  const user = await makeUser("Journey");
  await connectDemoMailbox(user);
  const indigo = await sql<{ id: string; status: string }>(
    "select id, status from cases where user_id = $1 and transaction_id = $2",
    [user.id, "BOOKING-98271"],
  );
  assert.ok(indigo[0]);
  const request = await sql<{ id: string; question: string }>(
    "select id, question from human_requests where case_id = $1 and status = 'open'",
    [indigo[0].id],
  );
  assert.match(request[0]?.question ?? "", /receive/i);
  await assert.rejects(() => sendOutreach(user, indigo[0].id, false));
  const beforeApproval = await sql<{ n: string }>(
    "select count(*)::text as n from communications where case_id = $1 and direction = 'outbound'",
    [indigo[0].id],
  );
  assert.equal(Number(beforeApproval[0]?.n ?? 0), 0);

  await answerRequest(user, request[0].id, "not_received");
  await assert.rejects(() => approveCase(user, indigo[0].id, false));
  await approveCase(user, indigo[0].id, true);
  const sent = await sql<{ recipient: string; body: string }>(
    "select recipient, body from communications where case_id = $1 and direction = 'outbound'",
    [indigo[0].id],
  );
  assert.equal(sent[0]?.recipient, "demo-merchant@samadhan.local");
  assert.match(sent[0]?.body ?? "", /BOOKING-98271/);

  const afterSend = await sql<{ status: string; confirmed_recovery: string | number }>(
    "select status, confirmed_recovery from cases where id = $1",
    [indigo[0].id],
  );
  assert.notEqual(afterSend[0]?.status, "recovered");
  assert.equal(Number(afterSend[0]?.confirmed_recovery ?? 0), 0);

  const confirm = await sql<{ id: string }>(
    "select id from human_requests where case_id = $1 and status = 'open' and request_type = 'confirmation'",
    [indigo[0].id],
  );
  if (!confirm[0]) {
    const { simulateMerchantReply } = await import("./engine");
    await simulateMerchantReply(user, indigo[0].id, "approved");
  }
  const receipt = await sql<{ id: string }>(
    "select id from human_requests where case_id = $1 and status = 'open' and request_type = 'confirmation'",
    [indigo[0].id],
  );
  assert.ok(receipt[0]);
  const beforeConfirm = await loadState(user);
  await answerRequest(user, receipt[0].id, "fully_received");
  const recovered = await sql<{ status: string; confirmed_recovery: string | number }>(
    "select status, confirmed_recovery from cases where id = $1",
    [indigo[0].id],
  );
  assert.equal(recovered[0]?.status, "recovered");
  assert.equal(Number(recovered[0]?.confirmed_recovery ?? 0), 8450);
  const afterConfirm = await loadState(user);
  assert.ok(afterConfirm.ledger.recovered > beforeConfirm.ledger.recovered);
});
