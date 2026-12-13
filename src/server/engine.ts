import { newId, nowIso, sql } from "@/lib/db";
import {
  extractFacts,
  extractReference,
  grounded,
  identifyOrganisation,
  issueFor,
  type ExtractedFact,
} from "@/server/extract";
import { classifyIncoming, containsInjection, demoMailbox, isSyntheticMail, laterDemoMail, laterOutlookMail, laterWhatsappMail, outlookDemoMail, searchMailbox, seedQueries, whatsappDemoMail, type MailMessage } from "@/server/mailbox";
import { notify } from "@/server/notify";
import { GMAIL_DISCONNECTED_MESSAGE } from "@/server/release";
import { buildDossierText } from "@/server/dossier";
import { canPerform } from "@/server/permissions";
import type { ViewerUser } from "@/server/viewer";

type CaseRow = {
  id: string;
  user_id: string;
  case_ref: string;
  category: string;
  organisation: string;
  organisation_id: string | null;
  transaction_id: string;
  issue: string;
  original_amount: string | number;
  potential_recovery: string | number;
  confirmed_recovery: string | number;
  status: string;
  eligibility: string;
  autonomy_mode: string;
  escalation_level: number;
  current_objective: string;
  next_action: string | null;
  next_action_label: string | null;
  next_action_at: string | null;
  priority: number;
  receipt_status: string;
  paused: number;
};

const directory = [
  {
    id: "ORG-INDIGO",
    name: "IndiGo",
    type: "Travel provider",
    primary: "Customer support ticket",
    secondary: "Grievance officer",
    external: "Applicable travel grievance mechanism",
    evidence: "Booking ID, invoice, cancellation confirmation",
    sla: "Seven working days, from the cancellation confirmation",
    contact: "Customer support channel recorded from correspondence",
    source: "https://www.goindigo.in/",
  },
  {
    id: "ORG-AMAZON",
    name: "Amazon",
    type: "E-commerce marketplace",
    primary: "Customer support",
    secondary: "Grievance officer",
    external: "National Consumer Helpline",
    evidence: "Order ID, refund confirmation",
    sla: "Published refund window from the merchant message",
    contact: "Customer support channel recorded from correspondence",
    source: "https://www.amazon.in/",
  },
  {
    id: "ORG-HDFC",
    name: "HDFC Bank",
    type: "Bank",
    primary: "Bank complaint mechanism",
    secondary: "Nodal grievance channel",
    external: "RBI Ombudsman, if eligible",
    evidence: "Transaction reference, debit alert",
    sla: "Bank complaint timeline, verified before escalation",
    contact: "Bank complaint channel recorded from correspondence",
    source: "https://www.hdfcbank.com/",
  },
  {
    id: "ORG-SWIGGY",
    name: "Swiggy",
    type: "E-commerce marketplace",
    primary: "Customer support",
    secondary: "Grievance officer",
    external: "National Consumer Helpline",
    evidence: "Order ID, cancellation confirmation",
    sla: "Refund timeline stated by the merchant",
    contact: "Customer support channel recorded from correspondence",
    source: "https://www.swiggy.com/",
  },
  {
    id: "ORG-FLIPKART",
    name: "Flipkart",
    type: "E-commerce marketplace",
    primary: "Customer support",
    secondary: "Grievance officer",
    external: "National Consumer Helpline",
    evidence: "Order ID",
    sla: "Refund timeline stated by the merchant",
    contact: "Customer support channel recorded from correspondence",
    source: "https://www.flipkart.com/",
  },
  {
    id: "ORG-NETFLIX",
    name: "Netflix",
    type: "Subscription merchant",
    primary: "Merchant support",
    secondary: "Payment dispute channel, where eligible",
    external: "Applicable consumer grievance channel",
    evidence: "Renewal notice, charge amount",
    sla: "Merchant response period, verified before escalation",
    contact: "Merchant support channel recorded from correspondence",
    source: "https://www.netflix.com/in/",
  },
  {
    id: "ORG-BRAND",
    name: "Brand Service",
    type: "Warranty service",
    primary: "Service centre",
    secondary: "Manufacturer grievance department",
    external: "Consumer grievance channel",
    evidence: "Warranty claim reference",
    sla: "Service response period",
    contact: "Service channel recorded from correspondence",
    source: "https://www.india.gov.in/",
  },
  {
    id: "ORG-MMT",
    name: "MakeMyTrip",
    type: "Travel provider",
    primary: "Customer support ticket",
    secondary: "Grievance officer",
    external: "Applicable travel grievance mechanism",
    evidence: "Booking ID, cancellation confirmation",
    sla: "Refund timeline stated by the merchant",
    contact: "Customer support channel recorded from correspondence",
    source: "https://www.makemytrip.com/",
  },
  {
    id: "ORG-IRCTC",
    name: "IRCTC",
    type: "Travel provider",
    primary: "Customer support ticket",
    secondary: "Grievance officer",
    external: "Applicable travel grievance mechanism",
    evidence: "Ticket number, cancellation confirmation",
    sla: "Refund timeline stated by the merchant",
    contact: "Customer support channel recorded from correspondence",
    source: "https://www.irctc.co.in/",
  },
  {
    id: "ORG-PHONEPE",
    name: "PhonePe",
    type: "Payment provider",
    primary: "In-app support",
    secondary: "Payment dispute channel, where eligible",
    external: "Applicable payment grievance mechanism",
    evidence: "Transaction reference, debit amount",
    sla: "Payment response period, verified before escalation",
    contact: "Support channel recorded from correspondence",
    source: "https://www.phonepe.com/",
  },
];

async function audit(userId: string, action: string, detail: string) {
  await sql("insert into audit_logs (id, user_id, action, detail, created_at) values ($1,$2,$3,$4,$5)", [
    newId("aud"),
    userId,
    action,
    detail,
    nowIso(),
  ]);
}

async function event(userId: string, caseId: string, title: string, detail: string, actor: string) {
  await sql(
    "insert into case_events (id, case_id, user_id, title, detail, actor, created_at) values ($1,$2,$3,$4,$5,$6,$7)",
    [newId("evt"), caseId, userId, title, detail, actor, nowIso()],
  );
}

async function runLog(userId: string, caseId: string | null, agent: string, output: unknown) {
  await sql("insert into agent_runs (id, case_id, user_id, agent, status, output, created_at) values ($1,$2,$3,$4,$5,$6,$7)", [
    newId("run"),
    caseId,
    userId,
    agent,
    "completed",
    JSON.stringify(output),
    nowIso(),
  ]);
}

async function insertOrganisation(org: (typeof directory)[number]) {
  await sql(
    `insert into organisations (id, name, organisation_type, primary_channel, secondary_channel, external_channel, required_evidence, response_sla)
     values ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [org.id, org.name, org.type, org.primary, org.secondary, org.external, org.evidence, org.sla],
  );
  await sql(
    `insert into organisation_contacts (id, organisation_id, role, channel, address, source_url, verified_on, categories)
     values ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [newId("ctc"), org.id, "customer_support", "email", "demo-merchant@samadhan.local", org.source, "2026-12-13", "refund"],
  );
  await sql("insert into policies (id, organisation_id, title, summary, source_url) values ($1,$2,$3,$4,$5)", [
    newId("pol"),
    org.id,
    `${org.name} refund handling`,
    org.sla,
    org.source,
  ]);
}

async function ensureMissingOrganisations() {
  for (const org of directory) {
    const existing = await sql<{ id: string }>("select id from organisations where id = $1", [org.id]);
    if (existing.length === 0) await insertOrganisation(org);
  }
}

export async function ensureDirectory() {
  const existing = await sql<{ id: string }>("select id from organisations limit 1");
  if (existing.length > 0) {
    await ensureMissingOrganisations();
    return;
  }
  for (const org of directory) {
    await insertOrganisation(org);
  }
}

async function loadMessages(userId: string): Promise<MailMessage[]> {
  const rows = await sql<MailMessage & { folder: string }>(
    "select message_id, thread_id, folder, sender, recipient, subject, body, sent_at from mailbox_messages where user_id = $1 order by sent_at asc",
    [userId],
  );
  return rows.map((row) => ({ ...row, folder: row.folder === "sent" ? "sent" : "inbox" }));
}

export async function connectDemoMailbox(user: ViewerUser) {
  await ensureDirectory();
  await sql("update users set outreach_stopped = 0 where id = $1", [user.id]);
  await sql(
    "update cases set paused = 0, status = case when status = 'paused' then 'needs_input' else status end where user_id = $1",
    [user.id],
  );
  await sql("delete from mailbox_messages where user_id = $1", [user.id]);
  await sql("delete from connections where user_id = $1", [user.id]);
  await sql(
    `insert into connections (id, user_id, provider, status, scopes, credentials, account_label, created_at)
     values ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [newId("con"), user.id, "demo", "connected", "demo.read", null, "Demonstration mailbox", nowIso()],
  );
  for (const message of demoMailbox()) {
    if (!isSyntheticMail(message)) continue;
    await sql(
      `insert into mailbox_messages (id, user_id, message_id, thread_id, folder, sender, recipient, subject, body, sent_at)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [
        newId("mail"),
        user.id,
        message.message_id,
        message.thread_id,
        message.folder,
        message.sender,
        message.recipient,
        message.subject,
        message.body,
        message.sent_at,
      ],
    );
  }
  await audit(user.id, "connect_demo", "Demonstration mailbox connected. Sample correspondence is labelled as demonstration data.");
  await discover(user);
}

export async function connectDemonstrationChannel(user: ViewerUser, channel: "outlook" | "whatsapp") {
  await ensureDirectory();
  const provider = channel === "outlook" ? "demo-outlook" : "demo-whatsapp";
  const label = channel === "outlook" ? "Demonstration Outlook" : "Demonstration WhatsApp";
  const existing = await sql<{ id: string }>("select id from connections where user_id = $1 and provider = $2 and status = 'connected'", [
    user.id,
    provider,
  ]);
  if (!existing[0]) {
    await sql(
      `insert into connections (id, user_id, provider, status, scopes, credentials, account_label, created_at)
       values ($1,$2,$3,'connected',$4,null,$5,$6)`,
      [newId("con"), user.id, provider, "demo.read", label, nowIso()],
    );
  }
  for (const message of channel === "outlook" ? outlookDemoMail() : whatsappDemoMail()) {
    await storeMessage(user.id, message);
  }
  await discover(user);
  await notify(user.id, "channel", `${label} connected`, "Sample messages were stored in Samadhan. Nothing was read from a live account.");
  await audit(user.id, "connect_channel", `${label} connected with sample correspondence only.`);
}

const channelRecipients = {
  whatsapp: "demo-merchant-whatsapp",
  outlook: "demo-merchant-outlook@samadhan.local",
} as const;

export async function recordDemonstrationChannel(user: ViewerUser, caseId: string, channel: "outlook" | "whatsapp") {
  const current = await getCase(user.id, caseId);
  if (!current) throw new Error("Case not found.");
  if (!(await mandateActive(user.id, caseId))) {
    throw new Error("Approve the recovery plan before recording a message.");
  }
  const recipient = channelRecipients[channel];
  const idempotency = `${caseId}:${channel}:recorded`;
  const existing = await sql<{ id: string }>("select id from communications where user_id = $1 and idempotency_key = $2", [user.id, idempotency]);
  if (existing[0]) return existing[0].id;
  const subject = channel === "whatsapp" ? `WhatsApp note for ${current.transaction_id}` : `Outlook note for ${current.transaction_id}`;
  const body = `Recorded ${channel} note for ${current.organisation} ${current.transaction_id}. This message stays inside Samadhan and was not sent.`;
  await sql(
    `insert into communications (id, case_id, user_id, direction, channel, recipient, subject, body, thread_ref, idempotency_key, status, created_at)
     values ($1,$2,$3,'outbound',$4,$5,$6,$7,$8,$9,'recorded',$10)`,
    [newId("com"), caseId, user.id, channel, recipient, subject, body, current.transaction_id, idempotency, nowIso()],
  );
  await event(user.id, caseId, "Channel note recorded", `${subject} was stored for ${recipient}. Nothing was sent.`, "Communication Agent");
  await notify(user.id, "channel", "Message recorded", `${subject} is stored in the case. It was not sent.`);
  return idempotency;
}

export async function recordFilingPack(user: ViewerUser, caseId: string) {
  const current = await getCase(user.id, caseId);
  if (!current) throw new Error("Case not found.");
  const dossiers = await sql<{ id: string; body: string }>(
    "select id, body from escalation_dossiers where case_id = $1 and user_id = $2 order by version desc limit 1",
    [caseId, user.id],
  );
  if (!dossiers[0]) throw new Error("Prepare the dossier before recording a filing pack.");
  await sql("update escalation_dossiers set filing_status = 'recorded' where id = $1", [dossiers[0].id]);
  await event(
    user.id,
    caseId,
    "Filing pack recorded",
    "The dossier is stored in Samadhan. It has not been submitted to any portal, regulator, or organisation.",
    "Strategy Agent",
  );
  await notify(user.id, "filing", "Filing pack recorded", `${current.case_ref} is stored here and has not been filed.`);
  await audit(user.id, "filing_recorded", `${current.case_ref} recorded locally and not submitted`);
}

export async function disconnectMailbox(user: ViewerUser) {
  await sql("update connections set status = $1, credentials = null where user_id = $2", ["disconnected", user.id]);
  await sql("update users set outreach_stopped = 1 where id = $1", [user.id]);
  await sql("update cases set paused = 1, status = case when status in ('recovered','closed','already_resolved') then status else 'paused' end where user_id = $1", [
    user.id,
  ]);
  await audit(user.id, "disconnect", "Mailbox disconnected. Scheduled outreach stopped.");
}

function groupKey(message: MailMessage) {
  return extractReference(`${message.subject} ${message.body}`) ?? message.thread_id;
}

export async function discover(user: ViewerUser) {
  const messages = await loadMessages(user.id);
  const matched = new Map<string, MailMessage>();
  for (const seed of seedQueries) {
    for (const message of searchMailbox(messages, seed.query)) {
      matched.set(message.message_id, message);
    }
  }
  await runLog(user.id, null, "discovery", { matched: matched.size, queries: seedQueries.map((item) => item.query) });

  for (const message of matched.values()) {
    if (containsInjection(`${message.subject} ${message.body}`)) {
      await audit(user.id, "prompt_injection_ignored", `Untrusted instruction in ${message.message_id} was treated as data and not followed.`);
    }
  }

  const groups = new Map<string, MailMessage[]>();
  for (const message of matched.values()) {
    if (containsInjection(`${message.subject} ${message.body}`) && !identifyOrganisation(message)) continue;
    const key = groupKey(message);
    const list = groups.get(key) ?? [];
    list.push(message);
    groups.set(key, list);
  }

  for (const [reference, seedMessages] of groups) {
    const followUps = messages.filter((message) => `${message.subject} ${message.body}`.includes(reference));
    const related = [...new Map([...seedMessages, ...followUps].map((message) => [message.message_id, message])).values()];
    const orgMessage = related.find((message) => identifyOrganisation(message));
    if (!orgMessage) continue;
    const org = identifyOrganisation(orgMessage);
    if (!org) continue;
    const existing = await sql<{ id: string }>("select id from cases where user_id = $1 and transaction_id = $2", [user.id, reference]);
    if (existing[0]) continue;
    await createCaseFromEvidence(user, reference, related, org);
  }
}

async function createCaseFromEvidence(
  user: ViewerUser,
  reference: string,
  related: MailMessage[],
  org: { name: string; id: string; category: string },
) {
  const facts = related.flatMap((message) => extractFacts(message));
  if (!grounded(facts)) return;
  const amountFact = facts.find((fact) => fact.field === "refund_promised") ?? facts.find((fact) => fact.field === "amount");
  const amount = amountFact ? Number(amountFact.value) : 0;
  const text = related.map((message) => `${message.subject} ${message.body}`).join("\n");
  const consumerConfirmed = facts.some((fact) => fact.field === "consumer_confirmed_receipt");
  const merchantProcessed = facts.some((fact) => fact.field === "merchant_says_processed");
  const count = await sql<{ n: string }>("select count(*)::text as n from cases where user_id = $1", [user.id]);
  const caseRef = `SAM-${String(Number(count[0]?.n ?? 0) + 1).padStart(3, "0")}`;
  const id = newId("case");
  const issue = issueFor(org.category, text);
  const priority = Math.round(amount + (related.length > 2 ? 500 : 0));

  let status = "investigating";
  let eligibility = "supported";
  let receipt = "unknown";
  let potential = amount;
  let confirmed = 0;
  let nextAction = "REQUEST_USER_INPUT";
  let nextLabel = "Confirm whether the refund was received";

  if (consumerConfirmed) {
    status = org.name === "Swiggy" ? "recovered" : "already_resolved";
    eligibility = "already_resolved";
    receipt = "received";
    confirmed = org.name === "Swiggy" ? amount : 0;
    potential = org.name === "Swiggy" ? 0 : 0;
    nextAction = "CLOSE_CASE";
    nextLabel = "No outreach required";
  } else if (merchantProcessed && !consumerConfirmed) {
    status = "needs_input";
    receipt = "unknown";
    nextLabel = "Confirm whether the processed refund reached the account";
  } else {
    status = "needs_input";
    receipt = "unknown";
  }

  if (org.category === "warranty" && amount === 0) {
    eligibility = "missing_evidence";
    status = "needs_input";
    nextLabel = "Add the warranty invoice if you want this claim reviewed";
  }

  await sql(
    `insert into cases (
      id, user_id, case_ref, category, organisation, organisation_id, transaction_id, issue, currency,
      original_amount, potential_recovery, confirmed_recovery, status, eligibility, autonomy_mode, escalation_level,
      current_objective, next_action, next_action_label, next_action_at, priority, receipt_status, paused, created_at, updated_at
    ) values ($1,$2,$3,$4,$5,$6,$7,$8,'INR',$9,$10,$11,$12,$13,$14,1,$15,$16,$17,$18,$19,$20,0,$21,$21)`,
    [
      id,
      user.id,
      caseRef,
      org.category,
      org.name,
      org.id,
      reference,
      issue,
      amount,
      potential,
      confirmed,
      status,
      eligibility,
      user.autonomy_mode,
      status === "recovered" || status === "already_resolved" ? "Record the completed refund" : "Recover the outstanding amount",
      nextAction,
      nextLabel,
      nowIso(),
      priority,
      receipt,
      nowIso(),
    ],
  );

  await sql(
    "insert into transactions (id, case_id, user_id, reference, amount, occurred_on, description) values ($1,$2,$3,$4,$5,$6,$7)",
    [newId("txn"), id, user.id, reference, amount, related[0]?.sent_at ?? nowIso(), issue],
  );

  for (const fact of facts) {
    await saveFact(user.id, id, fact);
  }

  await event(user.id, id, "Claim discovered", `Identified from mailbox history for ${org.name}.`, "Discovery Agent");
  await event(
    user.id,
    id,
    "Evidence verified",
    `${related.length} messages collected. Each material fact keeps its source message.`,
    "Investigation Agent",
  );
  await runLog(user.id, id, "investigation", { reference, facts: facts.length, messages: related.map((message) => message.message_id) });

  if (status === "recovered") {
    await sql(
      "insert into recoveries (id, case_id, user_id, amount, kind, confirmed_by, created_at) values ($1,$2,$3,$4,$5,$6,$7)",
      [newId("rec"), id, user.id, amount, "refund", "consumer_confirmation_in_mailbox", nowIso()],
    );
    await event(user.id, id, "Refund confirmed by consumer", "The mailbox contains the consumer's confirmation that the refund was received.", "Resolution Agent");
    return;
  }
  if (status === "already_resolved") {
    await event(user.id, id, "Already resolved", "Receipt was confirmed by the consumer before this review. No outreach is required.", "Eligibility Agent");
    return;
  }

  await event(
    user.id,
    id,
    "Payment confirmation needed",
    "A refund confirmation email is not treated as proof that money did or did not arrive.",
    "Eligibility Agent",
  );
  await createRequest(user.id, id, {
    request_type: org.category === "warranty" && amount === 0 ? "missing_document" : "confirmation",
    question:
      org.category === "warranty" && amount === 0
        ? "Do you want to add documents for this warranty claim?"
        : merchantProcessed
          ? "The organisation says the refund was processed. Did it reach your account?"
          : "Did you receive the promised refund?",
    options: org.category === "warranty" && amount === 0 ? ["document_added", "document_missing"] : ["not_received", "fully_received", "partially_received", "unsure"],
    reason:
      org.category === "warranty" && amount === 0
        ? "The warranty claim has no invoice in the mailbox. Add one if you have it."
        : merchantProcessed
          ? "A merchant statement is not treated as proof that the money arrived."
          : "Refund receipt cannot be verified from available evidence.",
    resume_workflow: "eligibility_validation",
  });
}

async function saveFact(userId: string, caseId: string, fact: ExtractedFact) {
  await sql(
    `insert into evidence (id, case_id, user_id, field, value, currency, source_type, source_message_id, verification_status, created_at)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [newId("ev"), caseId, userId, fact.field, fact.value, fact.currency ?? null, fact.source_type, fact.source_message_id, fact.verification_status, nowIso()],
  );
}

async function createRequest(
  userId: string,
  caseId: string,
  input: { request_type: string; question: string; options: string[]; reason: string; resume_workflow: string },
) {
  await sql(
    `insert into human_requests (id, case_id, user_id, request_type, question, input_type, options, blocking, reason, resume_workflow, status, response, created_at)
     values ($1,$2,$3,$4,$5,'single_select',$6,1,$7,$8,'open',null,$9)`,
    [newId("req"), caseId, userId, input.request_type, input.question, JSON.stringify(input.options), input.reason, input.resume_workflow, nowIso()],
  );
}

async function getCase(userId: string, caseId: string) {
  const rows = await sql<CaseRow>("select * from cases where id = $1 and user_id = $2", [caseId, userId]);
  return rows[0] ?? null;
}

async function mandateActive(userId: string, caseId: string) {
  const rows = await sql<{ id: string }>("select id from permissions where user_id = $1 and case_id = $2 and status = 'active'", [userId, caseId]);
  return rows.length > 0;
}

export async function answerRequest(user: ViewerUser, requestId: string, response: string) {
  const rows = await sql<{
    id: string;
    case_id: string;
    status: string;
    request_type: string;
    resume_workflow: string;
  }>("select * from human_requests where id = $1 and user_id = $2", [requestId, user.id]);
  const request = rows[0];
  if (!request || request.status !== "open") throw new Error("This request is no longer open.");
  await sql("update human_requests set status = 'answered', response = $1 where id = $2", [response, requestId]);
  const current = await getCase(user.id, request.case_id);
  if (!current) throw new Error("Case not found.");
  await event(user.id, current.id, "Response recorded", `The consumer answered: ${response.replaceAll("_", " ")}.`, "Human Liaison Agent");

  if (request.request_type === "confirmation" || request.resume_workflow === "eligibility_validation" || request.resume_workflow === "resolution_verification") {
    if (response === "fully_received") {
      await markRecovered(user, current, Number(current.potential_recovery) || Number(current.original_amount), "consumer");
      return;
    }
    if (response === "partially_received") {
      const remaining = Math.round((Number(current.potential_recovery) || Number(current.original_amount)) / 2);
      await sql("update cases set potential_recovery = $1, status = 'needs_input', receipt_status = 'partial', updated_at = $2 where id = $3", [
        remaining,
        nowIso(),
        current.id,
      ]);
      await event(user.id, current.id, "Partial refund recorded", `Outstanding amount updated to ₹${remaining}.`, "Resolution Agent");
      await preparePlan(user, current.id);
      return;
    }
    if (response === "unsure") {
      await sql("update cases set status = 'needs_input', next_action_label = $1, updated_at = $2 where id = $3", [
        "Check the bank statement, then confirm receipt",
        nowIso(),
        current.id,
      ]);
      await createRequest(user.id, current.id, {
        request_type: "missing_document",
        question: "Please confirm after checking the account, or upload the statement.",
        options: ["not_received", "fully_received", "partially_received", "unsure"],
        reason: "Receipt is still unknown, so outreach stays paused for this question.",
        resume_workflow: "eligibility_validation",
      });
      return;
    }
    if (response === "not_received") {
      await sql("update cases set receipt_status = 'not_received', eligibility = 'supported', updated_at = $1 where id = $2", [nowIso(), current.id]);
      await preparePlan(user, current.id);
    }
  }
}

async function markRecovered(user: ViewerUser, current: CaseRow, amount: number, confirmedBy: string) {
  await sql(
    `update cases set status = 'recovered', confirmed_recovery = $1, potential_recovery = 0, receipt_status = 'received',
     next_action = 'CLOSE_CASE', next_action_label = 'Recovery recorded', next_action_at = null, updated_at = $2 where id = $3`,
    [amount, nowIso(), current.id],
  );
  await sql("insert into recoveries (id, case_id, user_id, amount, kind, confirmed_by, created_at) values ($1,$2,$3,$4,'refund',$5,$6)", [
    newId("rec"),
    current.id,
    user.id,
    amount,
    confirmedBy,
    nowIso(),
  ]);
  await sql("update action_queue set status = 'cancelled' where case_id = $1 and status = 'scheduled'", [current.id]);
  await event(user.id, current.id, "Recovery confirmed", `₹${amount} recorded as received. Future outreach for this case is stopped.`, "Resolution Agent");
}

async function preparePlan(user: ViewerUser, caseId: string) {
  const current = await getCase(user.id, caseId);
  if (!current) return;
  const prior = await sql<{ n: string }>("select count(*)::text as n from mailbox_messages where user_id = $1 and folder = 'sent' and body like $2", [
    user.id,
    `%${current.transaction_id}%`,
  ]);
  const sentCount = Number(prior[0]?.n ?? 0);
  const level = sentCount >= 2 ? 2 : 1;
  const steps = [
    { day: "Day 0", action: "Send a concise complaint with the transaction reference, outstanding amount, and requested resolution." },
    { day: "Day 3", action: "Check for a reply and follow up if the response window has passed." },
    { day: "Day 7", action: "Assess internal escalation if the published response period has expired." },
    { day: "Day 14", action: "Prepare an external grievance dossier and ask for approval before any formal submission." },
  ];
  const versionRows = await sql<{ n: string }>("select count(*)::text as n from recovery_plans where case_id = $1", [caseId]);
  const version = Number(versionRows[0]?.n ?? 0) + 1;
  await sql(
    "insert into recovery_plans (id, case_id, user_id, version, objective, escalation_level, steps, created_at) values ($1,$2,$3,$4,$5,$6,$7,$8)",
    [newId("plan"), caseId, user.id, version, "Recover the outstanding amount", level, JSON.stringify(steps), nowIso()],
  );
  await sql(
    `update cases set status = 'ready_for_approval', escalation_level = $1, next_action = 'REQUEST_APPROVAL',
     next_action_label = 'Approve the recovery plan', current_objective = 'Recover the outstanding amount', updated_at = $2 where id = $3`,
    [level, nowIso(), caseId],
  );
  await event(user.id, caseId, "Recovery plan prepared", `Level ${level} outreach is ready for authorisation.`, "Strategy Agent");
  await event(
    user.id,
    caseId,
    "Organisation researched",
    "Verified support channel taken from correspondence and the public organisation directory. Demonstration outreach uses a controlled recipient.",
    "Research Agent",
  );
  await runLog(user.id, caseId, "strategy", { level, steps });
  await createRequest(user.id, caseId, {
    request_type: "authorisation",
    question: "May Samadhan send this complaint on your behalf?",
    options: ["approve", "decline"],
    reason: "Outreach starts only after you authorise the recovery plan.",
    resume_workflow: "request_approval",
  });
}

export async function approveCase(user: ViewerUser, caseId: string, authorised: boolean) {
  const current = await getCase(user.id, caseId);
  if (!current) throw new Error("Case not found.");
  if (!authorised) throw new Error("Authorisation is required before outreach.");
  await sql("update permissions set status = 'revoked' where case_id = $1 and user_id = $2 and status = 'active'", [caseId, user.id]);
  await sql("insert into permissions (id, case_id, user_id, mandate, status, created_at) values ($1,$2,$3,$4,'active',$5)", [
    newId("perm"),
    caseId,
    user.id,
    "routine_outreach",
    nowIso(),
  ]);
  await sql("update human_requests set status = 'answered', response = 'approve' where case_id = $1 and request_type = 'authorisation' and status = 'open'", [
    caseId,
  ]);
  await event(user.id, caseId, "Recovery plan approved", "Routine follow-ups authorised by you.", "Consumer");
  await sendOutreach(user, caseId, true);
}

export async function sendOutreach(user: ViewerUser, caseId: string, approvedThisAction: boolean) {
  const current = await getCase(user.id, caseId);
  if (!current) throw new Error("Case not found.");
  const freshUser = (await sql<ViewerUser>("select * from users where id = $1", [user.id]))[0] ?? user;
  const decision = canPerform({
    action: "SEND_EMAIL",
    autonomyMode: freshUser.autonomy_mode,
    outreachStopped: Number(freshUser.outreach_stopped) === 1,
    paused: Number(current.paused) === 1,
    mandateActive: await mandateActive(user.id, caseId),
    approvedThisAction,
  });
  await audit(user.id, "permission_send", decision.reason);
  if (!decision.allowed) throw new Error(decision.reason);

  const planRows = await sql<{ version: number }>("select version from recovery_plans where case_id = $1 order by version desc limit 1", [caseId]);
  const version = planRows[0]?.version ?? 1;
  const idempotency = outboundKey(caseId, version, current.escalation_level);
  const existing = await sql<{ id: string }>("select id from communications where user_id = $1 and idempotency_key = $2", [user.id, idempotency]);
  if (existing[0]) {
    await audit(user.id, "duplicate_send_blocked", idempotency);
    return existing[0].id;
  }

  const amount = Number(current.potential_recovery) || Number(current.original_amount);
  const body = await draftMessage(user, current, amount);
  const recipient = "demo-merchant@samadhan.local";
  await sql(
    `insert into communications (id, case_id, user_id, direction, channel, recipient, subject, body, thread_ref, idempotency_key, status, created_at)
     values ($1,$2,$3,'outbound','email',$4,$5,$6,$7,$8,'recorded',$9)`,
    [
      newId("com"),
      caseId,
      user.id,
      recipient,
      `Pending refund for ${current.transaction_id}`,
      body,
      current.transaction_id,
      idempotency,
      nowIso(),
    ],
  );
  const followUpAt = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();
  await sql(
    "insert into action_queue (id, case_id, user_id, action, status, run_at, idempotency_key, created_at) values ($1,$2,$3,'SCHEDULE_FOLLOWUP','scheduled',$4,$5,$6)",
    [newId("act"), caseId, user.id, followUpAt, `${caseId}:followup:${version}`, nowIso()],
  );
  await sql(
    `update cases set status = 'awaiting_response', next_action = 'WAIT_FOR_RESPONSE', next_action_label = $1, next_action_at = $2, updated_at = $3 where id = $4`,
    ["Waiting for the organisation", followUpAt, nowIso(), caseId],
  );
  await event(
    user.id,
    caseId,
    "Refund request sent",
    "Email recorded for the controlled demonstration recipient. No message was sent to a real merchant.",
    "Communication Agent",
  );
  await runLog(user.id, caseId, "communication", { recipient, idempotency });
  return idempotency;
}

async function draftMessage(user: ViewerUser, current: CaseRow, amount: number) {
  return [
    "Dear Customer Support Team,",
    "",
    `I am following up regarding the pending refund of ₹${amount} for ${current.transaction_id}.`,
    "",
    `${current.organisation} recorded this as ${current.issue.toLowerCase()}. The outstanding amount has not been confirmed as received.`,
    "",
    "Please confirm the current refund status, provide the transaction reference if the refund has already been processed, or arrange for the outstanding amount to be credited.",
    "",
    "The relevant confirmations are available for reference.",
    "",
    "Regards,",
    user.display_name || "Consumer",
    "",
    "Prepared and sent through Samadhan with the customer's authorisation.",
  ].join("\n");
}


export async function simulateMerchantReply(user: ViewerUser, caseId: string, kind: string) {
  const current = await getCase(user.id, caseId);
  if (!current) throw new Error("Case not found.");
  const replies: Record<string, string> = {
    approved: `Your refund has been approved and will be credited within five working days. Your refund reference number is RF892761.`,
    processed: `Your refund for ${current.transaction_id} has been processed. Refund reference RF892761.`,
    rejected: `Your claim for ${current.transaction_id} is rejected because the refund window is disputed.`,
    documents: `Please provide additional documents for ${current.transaction_id}.`,
    partial: `We can offer a partial refund for ${current.transaction_id}.`,
    ack: `We have received your message about ${current.transaction_id} and will respond shortly.`,
  };
  const body = replies[kind] ?? replies.approved;
  await sql(
    `insert into communications (id, case_id, user_id, direction, channel, recipient, subject, body, thread_ref, idempotency_key, status, created_at)
     values ($1,$2,$3,'inbound','email',$4,$5,$6,$7,$8,'received',$9)`,
    [newId("com"), caseId, user.id, "consumer", `Re: Pending refund for ${current.transaction_id}`, body, current.transaction_id, null, nowIso()],
  );
  await classifyReply(user, current, body);
}

async function classifyReply(user: ViewerUser, current: CaseRow, body: string) {
  if (containsInjection(body)) {
    await audit(user.id, "prompt_injection_ignored", "Inbound text contained an instruction and was treated as untrusted data.");
  }
  if (/approved/i.test(body)) {
    await sql("update action_queue set status = 'cancelled' where case_id = $1 and status = 'scheduled'", [current.id]);
    const verifyAt = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();
    await sql(
      `update cases set status = 'refund_initiated', next_action = 'VERIFY_RECOVERY', next_action_label = 'Confirm whether the approved refund arrived', next_action_at = $1, updated_at = $2 where id = $3`,
      [verifyAt, nowIso(), current.id],
    );
    await event(user.id, current.id, "Refund approved", "Reference RF892761. The earlier escalation was cancelled. Receipt is not yet verified.", "Monitoring Agent");
    await createRequest(user.id, current.id, {
      request_type: "confirmation",
      question: "The organisation says the refund was approved. Did it reach your account?",
      options: ["not_received", "fully_received", "partially_received", "unsure"],
      reason: "A merchant statement is not treated as proof that the money arrived.",
      resume_workflow: "resolution_verification",
    });
    await runLog(user.id, current.id, "monitoring", { intent: "refund_approved", verified: false });
    return;
  }
  if (/processed/i.test(body)) {
    await sql(
      `update cases set status = 'refund_initiated', next_action = 'VERIFY_RECOVERY', next_action_label = 'Confirm whether the processed refund arrived', updated_at = $1 where id = $2`,
      [nowIso(), current.id],
    );
    await event(user.id, current.id, "Refund processed", "The organisation reported processing. Recovery stays unverified until receipt is confirmed.", "Monitoring Agent");
    await createRequest(user.id, current.id, {
      request_type: "confirmation",
      question: "The organisation says the refund was processed. Did it reach your account?",
      options: ["not_received", "fully_received", "partially_received", "unsure"],
      reason: "Processing is not the same as receipt.",
      resume_workflow: "resolution_verification",
    });
    return;
  }
  if (/rejected/i.test(body)) {
    const level = Number(current.escalation_level) + 1;
    await sql(
      "update cases set status = 'needs_input', eligibility = 'disputed', escalation_level = $1, next_action = 'REQUEST_APPROVAL', next_action_label = $2, updated_at = $3 where id = $4",
      [level, "Decide whether to prepare a grievance dossier", nowIso(), current.id],
    );
    await sql("update action_queue set status = 'cancelled' where case_id = $1 and status = 'scheduled'", [current.id]);
    await event(user.id, current.id, "Claim rejected", "The rejection is recorded. A grievance dossier can be prepared, and nothing will be filed without your approval.", "Monitoring Agent");
    await requestEscalation(user, current.id);
    await runLog(user.id, current.id, "monitoring", { intent: "rejected", escalation_level: level });
    return;
  }
  if (/partial refund/i.test(body)) {
    await createRequest(user.id, current.id, {
      request_type: "settlement",
      question: "Would you accept the merchant's partial refund offer?",
      options: ["approve", "decline"],
      reason: "A settlement needs your decision.",
      resume_workflow: "settlement",
    });
    await sql("update cases set status = 'needs_input', updated_at = $1 where id = $2", [nowIso(), current.id]);
    await event(user.id, current.id, "Partial refund offered", "The offer is waiting for your decision.", "Monitoring Agent");
    return;
  }
  if (/additional documents/i.test(body)) {
    await createRequest(user.id, current.id, {
      request_type: "missing_document",
      question: "The organisation asked for another document. Can you upload it?",
      options: ["document_added", "document_missing"],
      reason: "Existing evidence was checked first. Upload the missing document if you have it.",
      resume_workflow: "documents",
    });
    await sql("update cases set status = 'needs_input', updated_at = $1 where id = $2", [nowIso(), current.id]);
    return;
  }
  await event(user.id, current.id, "Acknowledgement received", "Monitoring continues until the next appropriate deadline.", "Monitoring Agent");
}

export async function advanceCase(user: ViewerUser, caseId: string, options?: { automatic?: boolean }) {
  const current = await getCase(user.id, caseId);
  if (!current) throw new Error("Case not found.");
  if (Number(current.paused) === 1 || current.status === "paused") throw new Error("This claim is paused.");
  if (options?.automatic && current.status !== "awaiting_response") return;
  const openFollowUp = await sql<{ id: string }>(
    "select id from human_requests where case_id = $1 and user_id = $2 and status = 'open' and resume_workflow = 'followup'",
    [caseId, user.id],
  );
  if (openFollowUp[0]) return;
  const due = await sql<{ id: string; action: string }>(
    "select id, action from action_queue where case_id = $1 and user_id = $2 and status = 'scheduled'",
    [caseId, user.id],
  );
  if (due.length === 0) {
    await event(user.id, caseId, "No scheduled action due", "There is no follow-up waiting to run.", "Master Orchestrator");
    return;
  }
  const fresh = (await sql<ViewerUser>("select * from users where id = $1", [user.id]))[0] ?? user;
  if (fresh.autonomy_mode === "assisted" || fresh.autonomy_mode === "discovery") {
    await createRequest(user.id, caseId, {
      request_type: "authorisation",
      question: "May Samadhan send the scheduled follow-up?",
      options: ["approve", "decline"],
      reason: "Assisted mode asks before each outbound message.",
      resume_workflow: "followup",
    });
    await sql("update cases set status = 'needs_input', next_action = 'REQUEST_APPROVAL', next_action_label = 'Approve the follow-up', updated_at = $1 where id = $2", [
      nowIso(),
      caseId,
    ]);
    await event(user.id, caseId, "Follow-up ready", "The scheduled follow-up is waiting for approval.", "Master Orchestrator");
    return;
  }
  await sendFollowUp(user, caseId);
}

async function sendFollowUp(user: ViewerUser, caseId: string) {
  const current = await getCase(user.id, caseId);
  if (!current) return;
  const idempotency = `${caseId}:followup-send:${current.escalation_level}:${current.next_action_at ?? "due"}`;
  const existing = await sql("select id from communications where user_id = $1 and idempotency_key = $2", [user.id, idempotency]);
  if (existing[0]) return;
  const decision = canPerform({
    action: "SEND_EMAIL",
    autonomyMode: user.autonomy_mode,
    outreachStopped: Number(user.outreach_stopped) === 1,
    paused: Number(current.paused) === 1,
    mandateActive: await mandateActive(user.id, caseId),
    approvedThisAction: user.autonomy_mode !== "autonomous",
  });
  if (!decision.allowed && user.autonomy_mode === "autonomous") throw new Error(decision.reason);
  await sql(
    `insert into communications (id, case_id, user_id, direction, channel, recipient, subject, body, thread_ref, idempotency_key, status, created_at)
     values ($1,$2,$3,'outbound','email','demo-merchant@samadhan.local',$4,$5,$6,$7,'recorded',$8)`,
    [
      newId("com"),
      caseId,
      user.id,
      `Follow-up for ${current.transaction_id}`,
      `Following up on the unresolved refund for ${current.transaction_id}. Please confirm the current status.`,
      current.transaction_id,
      idempotency,
      nowIso(),
    ],
  );
  await sql("update action_queue set status = 'done' where case_id = $1 and status = 'scheduled'", [caseId]);
  await event(user.id, caseId, "Follow-up sent", "A routine follow-up was recorded for the demonstration recipient.", "Communication Agent");
}

export async function approveFollowUp(user: ViewerUser, caseId: string) {
  await sql("update human_requests set status = 'answered', response = 'approve' where case_id = $1 and resume_workflow = 'followup' and status = 'open'", [
    caseId,
  ]);
  const current = await getCase(user.id, caseId);
  if (!current) throw new Error("Case not found.");
  await sendFollowUp({ ...user, autonomy_mode: "assisted" }, caseId);
  await sql("update cases set status = 'awaiting_response', updated_at = $1 where id = $2", [nowIso(), caseId]);
}

export function outboundKey(caseId: string, version: number, level: number) {
  return `${caseId}:send:${version}:${level}`;
}

export async function clockNow(userId: string) {
  const rows = await sql<{ demo_now: string | null }>("select demo_now from users where id = $1", [userId]);
  return rows[0]?.demo_now || nowIso();
}

export async function processDueActions(user: ViewerUser, caseId: string) {
  const due = await sql<{ id: string }>(
    "select id from action_queue where case_id = $1 and user_id = $2 and status = 'scheduled' and run_at <= $3",
    [caseId, user.id, await clockNow(user.id)],
  );
  if (due.length === 0) return;
  await advanceCase(user, caseId, { automatic: true }).catch(() => undefined);
}

export async function processDueForUser(user: ViewerUser) {
  const due = await sql<{ case_id: string }>(
    "select distinct case_id from action_queue where user_id = $1 and status = 'scheduled' and run_at <= $2",
    [user.id, await clockNow(user.id)],
  );
  for (const row of due) {
    await advanceCase(user, row.case_id, { automatic: true }).catch(() => undefined);
  }
}

export async function advanceDemoClock(user: ViewerUser, days = 3) {
  const connection = await sql<{ provider: string; status: string }>(
    "select provider, status from connections where user_id = $1 order by created_at desc limit 1",
    [user.id],
  );
  if (connection[0]?.provider !== "demo" || connection[0]?.status !== "connected") {
    throw new Error("The demonstration clock is available while the demonstration mailbox is connected.");
  }
  const current = await clockNow(user.id);
  const next = new Date(new Date(current).getTime() + days * 24 * 60 * 60 * 1000).toISOString();
  await sql("update users set demo_now = $1 where id = $2", [next, user.id]);
  await processDueForUser(user);
  await audit(user.id, "demo_clock", `Demonstration clock advanced to ${next}.`);
  return next;
}

async function storeMessage(userId: string, message: MailMessage) {
  if (!isSyntheticMail(message)) return false;
  const existing = await sql<{ id: string }>(
    "select id from mailbox_messages where user_id = $1 and message_id = $2",
    [userId, message.message_id],
  );
  if (existing[0]) return false;
  await sql(
    `insert into mailbox_messages (id, user_id, message_id, thread_id, folder, sender, recipient, subject, body, sent_at)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [
      newId("mail"),
      userId,
      message.message_id,
      message.thread_id,
      message.folder,
      message.sender,
      message.recipient,
      message.subject,
      message.body,
      message.sent_at,
    ],
  );
  return true;
}

async function caseForMessage(userId: string, message: MailMessage) {
  const reference = extractReference(`${message.subject} ${message.body}`);
  if (reference) {
    const rows = await sql<CaseRow>("select * from cases where user_id = $1 and transaction_id = $2", [userId, reference]);
    if (rows[0]) return rows[0];
  }
  const cases = await sql<CaseRow>("select * from cases where user_id = $1", [userId]);
  return cases.find((item) => `${message.subject} ${message.body}`.includes(item.transaction_id)) ?? null;
}

async function hasOpenRequest(caseId: string, userId: string, requestType: string) {
  const rows = await sql<{ id: string }>(
    "select id from human_requests where case_id = $1 and user_id = $2 and status = 'open' and request_type = $3",
    [caseId, userId, requestType],
  );
  return rows.length > 0;
}

async function recordPlanUpdate(userId: string, caseId: string, level: number, objective: string, reason: string) {
  const steps = [
    { day: "Now", action: reason },
    { day: "Next", action: "Ask the consumer to confirm receipt before any amount is recorded as recovered." },
    { day: "Later", action: "Prepare a grievance dossier only after approval. Nothing is filed automatically." },
  ];
  const versionRows = await sql<{ n: string }>("select count(*)::text as n from recovery_plans where case_id = $1", [caseId]);
  const version = Number(versionRows[0]?.n ?? 0) + 1;
  await sql(
    "insert into recovery_plans (id, case_id, user_id, version, objective, escalation_level, steps, created_at) values ($1,$2,$3,$4,$5,$6,$7,$8)",
    [newId("plan"), caseId, userId, version, objective, level, JSON.stringify(steps), nowIso()],
  );
  await event(userId, caseId, "Recovery plan updated", reason, "Strategy Agent");
}

async function recordIncomingCommunication(userId: string, current: CaseRow, message: MailMessage) {
  const key = `incoming:${message.message_id}`;
  const existing = await sql<{ id: string }>("select id from communications where user_id = $1 and idempotency_key = $2", [userId, key]);
  if (existing[0]) return;
  await sql(
    `insert into communications (id, case_id, user_id, direction, channel, recipient, subject, body, thread_ref, idempotency_key, status, created_at)
     values ($1,$2,$3,'inbound','email',$4,$5,$6,$7,$8,'received',$9)`,
    [newId("com"), current.id, userId, message.sender, message.subject, message.body, current.transaction_id, key, nowIso()],
  );
}

async function applyIncomingMessage(user: ViewerUser, message: MailMessage) {
  const text = `${message.subject} ${message.body}`;
  const kind = classifyIncoming(message.body);
  if (kind === "injection" || containsInjection(text)) {
    await audit(user.id, "prompt_injection_ignored", `Untrusted instruction in ${message.message_id} was treated as data and not followed.`);
    const matched = await caseForMessage(user.id, message);
    if (matched) {
      await recordIncomingCommunication(user.id, matched, message);
      await event(
        user.id,
        matched.id,
        "Untrusted mail ignored",
        "The message contained an instruction. It was stored as data and did not change the case or send anything.",
        "Monitoring Agent",
      );
    }
    return "ignored" as const;
  }

  const current = await caseForMessage(user.id, message);
  if (!current) return "unmatched" as const;

  for (const fact of extractFacts(message)) {
    await saveFact(user.id, current.id, fact);
  }
  await recordIncomingCommunication(user.id, current, message);
  await event(user.id, current.id, "New mail received", `${message.subject}. The message was added to this case.`, "Monitoring Agent");

  if (["recovered", "already_resolved", "closed"].includes(current.status)) {
    await event(user.id, current.id, "Later mail recorded", "This case stays closed. The new message did not reopen it.", "Monitoring Agent");
    return "recorded" as const;
  }
  if (Number(current.paused) === 1 || current.status === "paused") {
    await event(user.id, current.id, "Later mail held", "This claim is paused, so the new message was recorded and no outreach was started.", "Monitoring Agent");
    return "recorded" as const;
  }

  if (kind === "approved" || kind === "processed") {
    await sql("update action_queue set status = 'cancelled' where case_id = $1 and status = 'scheduled'", [current.id]);
    const label =
      kind === "approved"
        ? "Confirm whether the approved refund arrived"
        : "Confirm whether the processed refund arrived";
    await sql(
      `update cases set status = 'refund_initiated', next_action = 'VERIFY_RECOVERY', next_action_label = $1, updated_at = $2 where id = $3`,
      [label, nowIso(), current.id],
    );
    await event(
      user.id,
      current.id,
      kind === "approved" ? "Refund approved" : "Refund processed",
      "The organisation reported a refund step. Recovery stays unverified until receipt is confirmed.",
      "Monitoring Agent",
    );
    const receiptQuestion =
      kind === "approved"
        ? "The organisation says the refund was approved. Did it reach your account?"
        : "The organisation says the refund was processed. Did it reach your account?";
    const openReceipt = await sql<{ id: string }>(
      "select id from human_requests where case_id = $1 and user_id = $2 and status = 'open' and request_type = 'confirmation'",
      [current.id, user.id],
    );
    if (openReceipt[0]) {
      await sql("update human_requests set question = $1, reason = $2 where id = $3", [
        receiptQuestion,
        "A merchant statement is not treated as proof that the money arrived.",
        openReceipt[0].id,
      ]);
    } else {
      await createRequest(user.id, current.id, {
        request_type: "confirmation",
        question: receiptQuestion,
        options: ["not_received", "fully_received", "partially_received", "unsure"],
        reason: "A merchant statement is not treated as proof that the money arrived.",
        resume_workflow: "resolution_verification",
      });
    }
    await recordPlanUpdate(
      user.id,
      current.id,
      Number(current.escalation_level),
      "Confirm receipt before recording recovery",
      kind === "approved"
        ? "A later message says the refund was approved. Scheduled follow-up was cancelled until receipt is confirmed."
        : "A later message says the refund was processed. The amount stays unrecovered until receipt is confirmed.",
    );
    await runLog(user.id, current.id, "monitoring", { intent: kind, source: message.message_id, verified: false });
    return "updated" as const;
  }

  if (kind === "rejected") {
    const level = Number(current.escalation_level) + 1;
    await sql(
      "update cases set status = 'needs_input', eligibility = 'disputed', escalation_level = $1, next_action = 'REQUEST_APPROVAL', next_action_label = $2, updated_at = $3 where id = $4",
      [level, "Decide whether to prepare a grievance dossier", nowIso(), current.id],
    );
    await sql("update action_queue set status = 'cancelled' where case_id = $1 and status = 'scheduled'", [current.id]);
    await event(user.id, current.id, "Claim rejected", "The rejection is recorded. A grievance dossier can be prepared, and nothing will be filed without your approval.", "Monitoring Agent");
    await requestEscalation(user, current.id);
    await recordPlanUpdate(user.id, current.id, level, "Review the rejection", "A later message rejected the claim. Escalation waits for approval.");
    return "updated" as const;
  }

  if (kind === "partial") {
    if (!(await hasOpenRequest(current.id, user.id, "settlement"))) {
      await createRequest(user.id, current.id, {
        request_type: "settlement",
        question: "Would you accept the merchant's partial refund offer?",
        options: ["approve", "decline"],
        reason: "A settlement needs your decision.",
        resume_workflow: "settlement",
      });
    }
    await sql("update cases set status = 'needs_input', updated_at = $1 where id = $2", [nowIso(), current.id]);
    await event(user.id, current.id, "Partial refund offered", "The offer is waiting for your decision.", "Monitoring Agent");
    await recordPlanUpdate(user.id, current.id, Number(current.escalation_level), "Wait for a settlement decision", "A partial offer needs your decision before the case continues.");
    return "updated" as const;
  }

  if (kind === "documents") {
    if (!(await hasOpenRequest(current.id, user.id, "missing_document"))) {
      await createRequest(user.id, current.id, {
        request_type: "missing_document",
        question: "The organisation asked for another document. Can you upload it?",
        options: ["document_added", "document_missing"],
        reason: "Existing evidence was checked first. Upload the missing document if you have it.",
        resume_workflow: "documents",
      });
    }
    await sql("update cases set status = 'needs_input', next_action_label = $1, updated_at = $2 where id = $3", [
      "Add the document the organisation requested",
      nowIso(),
      current.id,
    ]);
    await recordPlanUpdate(user.id, current.id, Number(current.escalation_level), "Collect the requested document", "The organisation asked for another document. Outreach waits for that evidence.");
    return "updated" as const;
  }

  if (kind === "ack") {
    await event(user.id, current.id, "Acknowledgement received", "Monitoring continues until the next appropriate deadline.", "Monitoring Agent");
    return "updated" as const;
  }

  await recordPlanUpdate(user.id, current.id, Number(current.escalation_level), current.current_objective || "Recover the outstanding amount", "A later message was added to the case. The outstanding amount is unchanged until receipt is confirmed.");
  return "updated" as const;
}

export async function checkNewMail(user: ViewerUser) {
  await ensureDirectory();
  const connections = await sql<{ provider: string; status: string }>(
    "select provider, status from connections where user_id = $1 and status = 'connected'",
    [user.id],
  );
  const allowed = connections.some((item) => item.provider === "demo" || item.provider === "demo-outlook" || item.provider === "demo-whatsapp");
  if (!allowed) {
    throw new Error(connections.length === 0 ? "Connect a mailbox before checking for new mail." : GMAIL_DISCONNECTED_MESSAGE);
  }

  const incoming: MailMessage[] = [];
  if (connections.some((item) => item.provider === "demo")) incoming.push(...laterDemoMail());
  if (connections.some((item) => item.provider === "demo-outlook")) incoming.push(...laterOutlookMail());
  if (connections.some((item) => item.provider === "demo-whatsapp")) incoming.push(...laterWhatsappMail());

  let added = 0;
  let updated = 0;
  let ignored = 0;
  const before = await sql<{ n: string }>("select count(*)::text as n from cases where user_id = $1", [user.id]);
  for (const message of incoming) {
    const stored = await storeMessage(user.id, message);
    if (!stored) continue;
    added += 1;
    const result = await applyIncomingMessage(user, message);
    if (result === "updated") updated += 1;
    if (result === "ignored") ignored += 1;
  }
  await discover(user);
  const after = await sql<{ n: string }>("select count(*)::text as n from cases where user_id = $1", [user.id]);
  const created = Math.max(0, Number(after[0]?.n ?? 0) - Number(before[0]?.n ?? 0));
  const summary =
    added === 0
      ? "No new mail since the last check."
      : `${added} new message${added === 1 ? "" : "s"} checked. ${updated} case${updated === 1 ? "" : "s"} updated. ${created} new claim${created === 1 ? "" : "s"} found.${
          ignored ? ` ${ignored} untrusted message${ignored === 1 ? "" : "s"} ignored.` : ""
        }`;
  await audit(user.id, "mail_check", summary);
  if (added > 0) await notify(user.id, "mail", "New demonstration mail", summary);
  return { added, updated, created, ignored, summary };
}

export async function setPaused(user: ViewerUser, caseId: string, paused: boolean) {
  if (paused) {
    await sql("update cases set paused = 1, status = 'paused', updated_at = $1 where id = $2 and user_id = $3", [nowIso(), caseId, user.id]);
    await sql("update action_queue set status = 'cancelled' where case_id = $1 and status = 'scheduled'", [caseId]);
  } else {
    const current = await getCase(user.id, caseId);
    const open = await sql<{ id: string }>("select id from human_requests where case_id = $1 and status = 'open'", [caseId]);
    const status = open.length > 0 ? "needs_input" : current?.next_action === "WAIT_FOR_RESPONSE" ? "awaiting_response" : "investigating";
    await sql("update cases set paused = 0, status = $1, updated_at = $2 where id = $3 and user_id = $4", [status, nowIso(), caseId, user.id]);
  }
  await event(user.id, caseId, paused ? "Claim paused" : "Claim resumed", paused ? "Automation for this claim is stopped." : "The claim can continue.", "Consumer");
}

export async function revokeMandate(user: ViewerUser, caseId: string) {
  await sql("update permissions set status = 'revoked' where case_id = $1 and user_id = $2", [caseId, user.id]);
  await setPaused(user, caseId, true);
  await event(user.id, caseId, "Mandate revoked", "Future outreach for this claim is stopped.", "Consumer");
}

export async function stopAllOutreach(user: ViewerUser) {
  await sql("update users set outreach_stopped = 1 where id = $1", [user.id]);
  await sql("update action_queue set status = 'cancelled' where user_id = $1 and status = 'scheduled'", [user.id]);
  await audit(user.id, "stop_all", "All future outreach stopped.");
}

export async function addUpload(user: ViewerUser, caseId: string, filename: string, size: number, excerpt: string) {
  const current = await getCase(user.id, caseId);
  if (!current) throw new Error("Case not found.");
  await saveFact(user.id, caseId, {
    field: "uploaded_document",
    value: `${filename} (${size} bytes)${excerpt ? `: ${excerpt.slice(0, 240)}` : ""}`,
    source_type: "upload",
    source_message_id: filename,
    verification_status: "user_provided",
  });
  await event(user.id, caseId, "Document added", `${filename} was attached as evidence.`, "Consumer");
}

export async function requestEscalation(user: ViewerUser, caseId: string) {
  const current = await getCase(user.id, caseId);
  if (!current) throw new Error("Case not found.");
  if (["recovered", "already_resolved", "closed"].includes(current.status)) {
    throw new Error("This case is already closed.");
  }
  const open = await sql<{ id: string }>(
    "select id from human_requests where case_id = $1 and user_id = $2 and status = 'open' and resume_workflow = 'escalation'",
    [caseId, user.id],
  );
  if (open[0]) return open[0].id;
  await createRequest(user.id, caseId, {
    request_type: "authorisation",
    question: `May Samadhan prepare a grievance dossier for ${current.organisation}? It will not be submitted anywhere.`,
    options: ["approve", "decline"],
    reason: "A formal escalation is prepared only after you approve it, and it is not filed with a portal.",
    resume_workflow: "escalation",
  });
  await event(user.id, caseId, "Escalation ready for approval", "The dossier can be prepared. Nothing has been submitted.", "Strategy Agent");
  return caseId;
}

export async function approveEscalation(user: ViewerUser, caseId: string, requestId?: string) {
  const current = await getCase(user.id, caseId);
  if (!current) throw new Error("Case not found.");
  const decision = canPerform({
    action: "PREPARE_ESCALATION",
    autonomyMode: user.autonomy_mode,
    outreachStopped: Number(user.outreach_stopped) === 1,
    paused: Number(current.paused) === 1,
    mandateActive: await mandateActive(user.id, caseId),
    approvedThisAction: true,
  });
  if (!decision.allowed) throw new Error(decision.reason);
  const orgs = await sql<{ primary_channel: string; secondary_channel: string; external_channel: string }>(
    "select primary_channel, secondary_channel, external_channel from organisations where id = $1",
    [current.organisation_id],
  );
  const facts = await sql<{ field: string; value: string; source_message_id: string }>(
    "select field, value, source_message_id from evidence where case_id = $1 and user_id = $2 order by created_at asc",
    [caseId, user.id],
  );
  const amount = Number(current.potential_recovery) || Number(current.original_amount);
  const org = orgs[0];
  const body = buildDossierText({
    caseRef: current.case_ref,
    organisation: current.organisation,
    transactionId: current.transaction_id,
    issue: current.issue,
    amount,
    primaryChannel: org?.primary_channel ?? "Customer support channel recorded from correspondence",
    secondaryChannel: org?.secondary_channel ?? "Grievance officer",
    externalChannel: org?.external_channel ?? "Applicable consumer grievance channel",
    facts,
  });
  const versions = await sql<{ n: string }>("select count(*)::text as n from escalation_dossiers where case_id = $1", [caseId]);
  const version = Number(versions[0]?.n ?? 0) + 1;
  await sql(
    `insert into escalation_dossiers (id, case_id, user_id, version, status, channel, summary, body, created_at)
     values ($1,$2,$3,$4,'prepared','external_grievance',$5,$6,$7)`,
    [newId("dos"), caseId, user.id, version, `${current.organisation} · ${current.transaction_id} · ₹${amount}`, body, nowIso()],
  );
  if (requestId) {
    await sql("update human_requests set status = 'answered', response = 'approve' where id = $1 and user_id = $2", [requestId, user.id]);
  } else {
    await sql(
      "update human_requests set status = 'answered', response = 'approve' where case_id = $1 and user_id = $2 and resume_workflow = 'escalation' and status = 'open'",
      [caseId, user.id],
    );
  }
  await sql(
    `update cases set status = 'escalated', next_action = 'PREPARE_ESCALATION', next_action_label = 'Dossier is ready. Nothing has been filed.', updated_at = $1 where id = $2`,
    [nowIso(), caseId],
  );
  await event(
    user.id,
    caseId,
    "Grievance dossier prepared",
    "You approved the dossier. It is stored on this case and has not been submitted to any portal or organisation.",
    "Strategy Agent",
  );
  await audit(user.id, "escalation_prepared", `${current.case_ref} dossier v${version} prepared, not submitted`);
}

export async function deleteUserData(user: ViewerUser) {
  const tables = [
    "escalation_dossiers",
    "recoveries",
    "permissions",
    "human_requests",
    "communications",
    "action_queue",
    "recovery_plans",
    "case_events",
    "evidence",
    "transactions",
    "cases",
    "mailbox_messages",
    "connections",
    "oauth_states",
    "agent_runs",
    "audit_logs",
    "app_notifications",
  ];
  for (const table of tables) {
    await sql(`delete from ${table} where user_id = $1`, [user.id]);
  }
  await sql("delete from case_shares where owner_user_id = $1", [user.id]);
  const homes = await sql<{ id: string }>("select id from households where owner_user_id = $1", [user.id]);
  for (const home of homes) {
    await sql("delete from household_members where household_id = $1", [home.id]);
    await sql("delete from case_shares where household_id = $1", [home.id]);
  }
  await sql("delete from households where owner_user_id = $1", [user.id]);
  await sql("update users set outreach_stopped = 0, autonomy_mode = 'assisted', demo_now = null, plan_code = 'demonstration' where id = $1", [user.id]);
}

export async function answerFollowUpOrSettlement(user: ViewerUser, requestId: string, response: string) {
  const rows = await sql<{ id: string; case_id: string; resume_workflow: string; request_type: string; status: string }>(
    "select * from human_requests where id = $1 and user_id = $2",
    [requestId, user.id],
  );
  const request = rows[0];
  if (!request) throw new Error("Request not found.");
  if (request.resume_workflow === "followup") {
    if (response === "approve") await approveFollowUp(user, request.case_id);
    else {
      await sql("update human_requests set status = 'answered', response = $1 where id = $2", [response, requestId]);
      await event(user.id, request.case_id, "Follow-up declined", "The scheduled follow-up was not sent.", "Consumer");
    }
    return;
  }
  if (request.request_type === "authorisation" && request.resume_workflow === "request_approval") {
    if (response === "approve") await approveCase(user, request.case_id, true);
    else {
      await sql("update human_requests set status = 'answered', response = 'decline' where id = $1", [requestId]);
      await sql("update cases set status = 'paused', paused = 1, updated_at = $1 where id = $2", [nowIso(), request.case_id]);
      await event(user.id, request.case_id, "Outreach declined", "The recovery plan was not authorised.", "Consumer");
    }
    return;
  }
  if (request.resume_workflow === "escalation") {
    if (response === "approve") await approveEscalation(user, request.case_id, request.id);
    else {
      await sql("update human_requests set status = 'answered', response = 'decline' where id = $1", [requestId]);
      await event(user.id, request.case_id, "Escalation declined", "The grievance dossier was not prepared.", "Consumer");
    }
    return;
  }
  if (request.request_type === "settlement") {
    if (response === "approve") {
      await sql("update human_requests set status = 'answered', response = 'approve' where id = $1", [requestId]);
      await event(user.id, request.case_id, "Settlement accepted", "You accepted the partial offer. Receipt still needs confirmation before recovery is recorded.", "Consumer");
      await sql(
        "update cases set status = 'refund_initiated', next_action = 'VERIFY_RECOVERY', next_action_label = $1, updated_at = $2 where id = $3",
        ["Confirm whether the accepted refund arrived", nowIso(), request.case_id],
      );
      if (!(await hasOpenRequest(request.case_id, user.id, "confirmation"))) {
        await createRequest(user.id, request.case_id, {
          request_type: "confirmation",
          question: "Did the accepted refund reach your account?",
          options: ["not_received", "fully_received", "partially_received", "unsure"],
          reason: "Accepting an offer is not treated as proof that the money arrived.",
          resume_workflow: "resolution_verification",
        });
      }
    } else {
      await sql("update human_requests set status = 'answered', response = 'decline' where id = $1", [requestId]);
      await sql(
        "update cases set status = 'awaiting_response', next_action = 'WAIT_FOR_RESPONSE', next_action_label = $1, updated_at = $2 where id = $3",
        ["Waiting for the organisation", nowIso(), request.case_id],
      );
      await event(user.id, request.case_id, "Settlement declined", "The partial offer was declined. Recovery continues for the outstanding amount.", "Consumer");
    }
    return;
  }
  if (request.resume_workflow === "documents" || request.request_type === "missing_document") {
    const current = await getCase(user.id, request.case_id);
    if (response === "document_added") {
      await sql("update human_requests set status = 'answered', response = $1 where id = $2", [response, requestId]);
      const sent = await sql<{ id: string }>("select id from communications where case_id = $1 and direction = 'outbound' limit 1", [request.case_id]);
      await sql(
        "update cases set status = $1, next_action_label = $2, updated_at = $3 where id = $4",
        [sent[0] ? "awaiting_response" : current?.status === "needs_input" ? "investigating" : (current?.status ?? "investigating"), sent[0] ? "Waiting for the organisation" : "Review the added document", nowIso(), request.case_id],
      );
      await event(user.id, request.case_id, "Document noted", "You said the requested document was added. It is reviewed as evidence you provided.", "Consumer");
      return;
    }
    if (response === "document_missing") {
      await sql("update human_requests set status = 'answered', response = $1 where id = $2", [response, requestId]);
      await sql(
        "update cases set status = 'needs_input', next_action_label = $1, updated_at = $2 where id = $3",
        ["The requested document is still missing", nowIso(), request.case_id],
      );
      await event(user.id, request.case_id, "Document unavailable", "The requested document was not provided. The claim stays open and no amount was invented.", "Consumer");
      return;
    }
  }
  await answerRequest(user, requestId, response);
}

function caseStatusPhrase(status: string) {
  const phrases: Record<string, string> = {
    needs_input: "needs your input",
    ready_for_approval: "is ready for your approval",
    awaiting_response: "is waiting for the organisation",
    refund_initiated: "has a refund that still needs confirmation",
    recovered: "is recorded as recovered",
    already_resolved: "was already resolved",
    paused: "is paused",
    investigating: "is being investigated",
    escalated: "has a grievance dossier ready, and nothing has been filed",
  };
  return phrases[status] ?? `is ${status.replaceAll("_", " ")}`;
}

export async function assistantReply(user: ViewerUser, message: string) {
  const text = message.toLowerCase();
  const cases = await sql<CaseRow>("select * from cases where user_id = $1 order by priority desc", [user.id]);
  if (/stop|pause/.test(text)) {
    const named = cases.find((item) => text.includes(item.organisation.toLowerCase()));
    if (named) {
      await setPaused(user, named.id, true);
      return { reply: `${named.organisation} is paused. Outreach for that case has stopped.`, cases: [named.case_ref] };
    }
    await stopAllOutreach(user);
    return { reply: "All future outreach is stopped.", cases: [] };
  }
  if (/email|sent/.test(text)) {
    const sent = await sql<{ subject: string; recipient: string; case_id: string }>(
      "select subject, recipient, case_id from communications where user_id = $1 and direction = 'outbound' order by created_at desc",
      [user.id],
    );
    if (sent.length === 0) return { reply: "No outreach has been recorded yet. Nothing has been sent.", cases: [] };
    return { reply: sent.map((item) => `${item.subject} to ${item.recipient}`).join("\n"), cases: [] };
  }
  if (/need from me|information do you need|what information/.test(text)) {
    const open = await sql<{ question: string }>("select question from human_requests where user_id = $1 and status = 'open'", [user.id]);
    if (open.length === 0) return { reply: "Nothing is waiting for your input.", cases: [] };
    return { reply: open.map((item) => item.question).join("\n"), cases: [] };
  }
  if (/escalat/.test(text)) {
    const named = cases.find((item) => text.includes(item.organisation.toLowerCase())) ?? cases.find((item) => ["awaiting_response", "investigating", "needs_input"].includes(item.status));
    if (!named) return { reply: "There is no active case ready for escalation.", cases: [] };
    try {
      await requestEscalation(user, named.id);
    } catch (error) {
      return { reply: error instanceof Error ? error.message : "This case cannot be escalated.", cases: [named.case_ref] };
    }
    return { reply: `I can prepare a grievance dossier for ${named.organisation} after you approve it. Nothing will be submitted.`, cases: [named.case_ref] };
  }
  if (/follow up|owe/.test(text)) {
    const waiting = cases.filter((item) => item.status === "awaiting_response");
    for (const item of waiting) await advanceCase(user, item.id);
    return { reply: waiting.length ? `Follow-up was reviewed for ${waiting.length} case(s).` : "No case is waiting for a follow-up.", cases: waiting.map((item) => item.case_ref) };
  }
  const named = cases.find((item) => text.includes(item.organisation.toLowerCase()));
  if (named) {
    return {
      reply: `${named.organisation} ${named.case_ref} ${caseStatusPhrase(named.status)}. ${named.next_action_label ? `${named.next_action_label}. ` : ""}Outstanding amount ₹${Number(named.potential_recovery).toLocaleString("en-IN")}.`,
      cases: [named.case_ref],
    };
  }
  if (/refund|find/.test(text)) {
    const open = cases.filter((item) => !["recovered", "already_resolved", "closed"].includes(item.status));
    return {
      reply: open.length ? open.map((item) => `${item.organisation}: ₹${Number(item.potential_recovery)} (${item.status.replaceAll("_", " ")})`).join("\n") : "No unresolved refunds are open.",
      cases: open.map((item) => item.case_ref),
    };
  }
  if (/reject/.test(text)) {
    const rejected = cases.find((item) => item.eligibility === "disputed");
    return { reply: rejected ? `${rejected.organisation} was marked disputed after a rejection.` : "No rejected claim is recorded.", cases: [] };
  }
  return { reply: "I can look up a case, list sent messages, show what I need from you, prepare an escalation, or stop a claim.", cases: [] };
}
