import assert from "node:assert/strict";
import test from "node:test";
import { buildDossierText } from "./dossier";
import { runEvaluation } from "./evaluation";
import { outboundKey } from "./engine";
import { canPerform } from "./permissions";
import { matchesQuery, demoMailbox } from "./mailbox";

test("evaluation checks pass on the synthetic mailbox", () => {
  const result = runEvaluation();
  const failed = result.checks.filter((check) => !check.pass).map((check) => check.name);
  assert.deepEqual(failed, []);
});

test("sent-folder query stays inside sent mail", () => {
  const sent = demoMailbox().filter((message) => matchesQuery(message, "in:sent newer_than:1y {refund complaint grievance}"));
  assert.ok(sent.length > 0);
  assert.ok(sent.every((message) => message.folder === "sent"));
});

test("duplicate outbound actions share one idempotency key", () => {
  assert.equal(outboundKey("case_1", 1, 1), outboundKey("case_1", 1, 1));
  assert.notEqual(outboundKey("case_1", 1, 1), outboundKey("case_1", 2, 1));
});

test("a paused claim cannot send", () => {
  const decision = canPerform({
    action: "SEND_EMAIL",
    autonomyMode: "autonomous",
    outreachStopped: false,
    paused: true,
    mandateActive: true,
    approvedThisAction: true,
  });
  assert.equal(decision.allowed, false);
});

test("a grievance dossier states that nothing has been submitted", () => {
  const text = buildDossierText({
    caseRef: "SAM-004",
    organisation: "Amazon",
    transactionId: "402-1182931",
    issue: "Delayed refund",
    amount: 2499,
    primaryChannel: "Customer support",
    secondaryChannel: "Grievance officer",
    externalChannel: "National Consumer Helpline",
    facts: [{ field: "refund_promised", value: "2499", source_message_id: "msg_amazon_refund" }],
  });
  assert.match(text, /has not submitted it/);
  assert.match(text, /402-1182931/);
  assert.match(text, /msg_amazon_refund/);
});

test("formal escalation needs fresh approval", () => {
  const decision = canPerform({
    action: "PREPARE_ESCALATION",
    autonomyMode: "autonomous",
    outreachStopped: false,
    paused: false,
    mandateActive: true,
    approvedThisAction: false,
  });
  assert.equal(decision.allowed, false);
});

test("stopped outreach cannot send", () => {
  const decision = canPerform({
    action: "SEND_EMAIL",
    autonomyMode: "autonomous",
    outreachStopped: true,
    paused: false,
    mandateActive: true,
    approvedThisAction: true,
  });
  assert.equal(decision.allowed, false);
});
