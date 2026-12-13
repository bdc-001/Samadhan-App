import type { MailMessage } from "@/server/mailbox";

export type ExtractedFact = {
  field: string;
  value: string;
  currency?: string;
  source_type: string;
  source_message_id: string;
  verification_status: string;
};

const orgRules: { test: RegExp; name: string; id: string; category: string }[] = [
  { test: /indigo/i, name: "IndiGo", id: "ORG-INDIGO", category: "travel_refund" },
  { test: /amazon/i, name: "Amazon", id: "ORG-AMAZON", category: "ecommerce_refund" },
  { test: /hdfc/i, name: "HDFC Bank", id: "ORG-HDFC", category: "payment_refund" },
  { test: /swiggy/i, name: "Swiggy", id: "ORG-SWIGGY", category: "ecommerce_refund" },
  { test: /flipkart/i, name: "Flipkart", id: "ORG-FLIPKART", category: "ecommerce_refund" },
  { test: /netflix/i, name: "Netflix", id: "ORG-NETFLIX", category: "subscription_refund" },
  { test: /warranty|brand\.example/i, name: "Brand Service", id: "ORG-BRAND", category: "warranty" },
  { test: /makemytrip/i, name: "MakeMyTrip", id: "ORG-MMT", category: "travel_refund" },
  { test: /irctc/i, name: "IRCTC", id: "ORG-IRCTC", category: "travel_refund" },
  { test: /phonepe/i, name: "PhonePe", id: "ORG-PHONEPE", category: "payment_refund" },
];

export function extractAmount(text: string): number | null {
  const match = text.match(/₹\s?([\d,]+)/);
  if (!match) return null;
  return Number(match[1].replaceAll(",", ""));
}

export function extractReference(text: string): string | null {
  const match = text.match(/\b(BOOKING-\d+|SWG-\d+|FK-\d+|HDFC-DUP-\d+|NET-\d+|WR-\d+|MMT-\d+|IRCTC-\d+|PP-\d+|\d{3}-\d{7})\b/);
  return match?.[1] ?? null;
}

export function identifyOrganisation(message: MailMessage) {
  const text = `${message.sender} ${message.subject} ${message.body}`;
  return orgRules.find((rule) => rule.test.test(text)) ?? null;
}

export function extractFacts(message: MailMessage): ExtractedFact[] {
  const facts: ExtractedFact[] = [];
  const amount = extractAmount(`${message.subject} ${message.body}`);
  const reference = extractReference(`${message.subject} ${message.body}`);
  const org = identifyOrganisation(message);
  const push = (field: string, value: string, verification = "merchant_stated") => {
    facts.push({
      field,
      value,
      currency: field.includes("amount") || field.includes("refund") ? "INR" : undefined,
      source_type: "gmail",
      source_message_id: message.message_id,
      verification_status: verification,
    });
  };
  if (org) push("organisation", org.name);
  if (reference) push("transaction_reference", reference);
  if (amount !== null) push("amount", String(amount));
  if (/refund of ₹|refund of/i.test(message.body) && amount !== null) push("refund_promised", String(amount), "merchant_confirmed");
  if (/seven working days/i.test(message.body)) push("refund_deadline", "Seven working days", "merchant_confirmed");
  if (/ticket #(\d+)/i.test(message.body)) {
    const ticket = message.body.match(/ticket #(\d+)/i)?.[1];
    if (ticket) push("previous_complaint", `Ticket #${ticket}`);
  }
  if (/i received the refund/i.test(message.body)) push("consumer_confirmed_receipt", "yes", "consumer_confirmed");
  if (/refund processed|has been credited|refund completed/i.test(message.body)) push("merchant_says_processed", "yes", "merchant_stated");
  return facts;
}

export function issueFor(category: string, text: string) {
  if (/cancel/i.test(text)) return category === "travel_refund" ? "Cancelled booking" : "Cancelled order";
  if (/duplicate/i.test(text)) return "Duplicate deduction";
  if (/subscription|renewal/i.test(text)) return "Unauthorised renewal";
  if (/warranty|rejected/i.test(text)) return "Rejected warranty claim";
  if (/pending|delayed|initiated/i.test(text)) return "Delayed refund";
  return "Potential refund";
}

export function grounded(facts: ExtractedFact[]) {
  return facts.every((fact) => Boolean(fact.source_message_id) && Boolean(fact.source_type));
}
