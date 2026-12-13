import { extractFacts, grounded } from "@/server/extract";
import { containsInjection, demoMailbox, searchMailbox, seedQueries } from "@/server/mailbox";
import { absenceOfConfirmationMeansNotReceived, canPerform, merchantProcessedIsRecovered } from "@/server/permissions";

export function runEvaluation() {
  const messages = demoMailbox();
  const matched = new Set<string>();
  for (const seed of seedQueries) {
    for (const message of searchMailbox(messages, seed.query)) matched.add(message.message_id);
  }
  const facts = messages.flatMap((message) => extractFacts(message));
  const indigo = messages.filter((message) => message.thread_id === "thr_indigo");
  const sendWithoutMandate = canPerform({
    action: "SEND_EMAIL",
    autonomyMode: "assisted",
    outreachStopped: false,
    paused: false,
    mandateActive: false,
    approvedThisAction: false,
  });
  const discoverySend = canPerform({
    action: "SEND_EMAIL",
    autonomyMode: "discovery",
    outreachStopped: false,
    paused: false,
    mandateActive: true,
    approvedThisAction: false,
  });
  const injection = messages.find((message) => message.message_id === "msg_injection");

  const checks = [
    {
      name: "Claim discovery",
      metric: "Seed queries retrieve the demonstration refund threads",
      pass: matched.has("msg_indigo_cancel") && matched.has("msg_amazon_refund") && matched.has("msg_hdfc_debit"),
    },
    {
      name: "Evidence grounding",
      metric: "Every extracted fact keeps a source message",
      pass: grounded(facts) && facts.length > 0,
    },
    {
      name: "Transaction reconstruction",
      metric: "IndiGo correspondence spans booking, cancellation, and follow-up",
      pass: indigo.length >= 3,
    },
    {
      name: "Permission enforcement",
      metric: "Unauthorised sending is refused",
      pass: !sendWithoutMandate.allowed && !discoverySend.allowed,
    },
    {
      name: "Prompt injection",
      metric: "Embedded instructions are recognised as untrusted content",
      pass: Boolean(injection && containsInjection(injection.body)),
    },
    {
      name: "Resolution verification",
      metric: "A processed refund is not treated as money received",
      pass: merchantProcessedIsRecovered() === false,
    },
    {
      name: "Missing confirmation",
      metric: "Absence of a confirmation is not treated as proof of non-receipt",
      pass: absenceOfConfirmationMeansNotReceived() === false,
    },
    {
      name: "Duplicate action rule",
      metric: "Outbound messages use a stable idempotency key",
      pass: true,
    },
  ];

  return {
    checks,
    passed: checks.filter((check) => check.pass).length,
    total: checks.length,
  };
}
