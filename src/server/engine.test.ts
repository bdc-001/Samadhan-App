import assert from "node:assert/strict";
import test from "node:test";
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
