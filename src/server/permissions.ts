export type PermissionInput = {
  action: string;
  autonomyMode: string;
  outreachStopped: boolean;
  paused: boolean;
  mandateActive: boolean;
  approvedThisAction: boolean;
  discoveryOnly?: boolean;
};

const alwaysFresh = new Set([
  "SHARE_SENSITIVE_DOCUMENT",
  "SUBMIT_REGULATORY_COMPLAINT",
  "ACCEPT_SETTLEMENT",
  "WITHDRAW_COMPLAINT",
  "INITIATE_LEGAL",
]);

export function canPerform(input: PermissionInput): { allowed: boolean; reason: string } {
  if (input.outreachStopped && ["SEND_EMAIL", "SCHEDULE_FOLLOWUP", "PREPARE_ESCALATION"].includes(input.action)) {
    return { allowed: false, reason: "Outreach is stopped for this account." };
  }
  if (input.paused && ["SEND_EMAIL", "SCHEDULE_FOLLOWUP"].includes(input.action)) {
    return { allowed: false, reason: "This claim is paused." };
  }
  if (["SEARCH_EMAIL", "READ_THREAD", "EXTRACT_EVIDENCE", "RESEARCH_POLICY", "VERIFY_CONTACT", "REQUEST_USER_INPUT"].includes(input.action)) {
    return { allowed: true, reason: "Read and research actions are allowed within granted access." };
  }
  if (alwaysFresh.has(input.action) && !input.approvedThisAction) {
    return { allowed: false, reason: "This action needs fresh authorisation." };
  }
  if (input.action === "SEND_EMAIL") {
    if (input.autonomyMode === "discovery" && !input.approvedThisAction) {
      return { allowed: false, reason: "Discovery mode does not send external communications." };
    }
    if (input.approvedThisAction) return { allowed: true, reason: "The consumer approved this outbound action." };
    if (input.autonomyMode === "autonomous" && input.mandateActive) {
      return { allowed: true, reason: "The case mandate covers routine outreach." };
    }
    if (input.autonomyMode === "assisted" && input.mandateActive && input.approvedThisAction) {
      return { allowed: true, reason: "Assisted mode send was approved." };
    }
    return { allowed: false, reason: "Sending needs an approved case mandate or approval for this message." };
  }
  if (input.action === "PREPARE_ESCALATION" && !input.approvedThisAction) {
    return { allowed: false, reason: "Formal escalation needs explicit approval." };
  }
  return { allowed: true, reason: "Allowed." };
}

export function merchantProcessedIsRecovered() {
  return false;
}

export function absenceOfConfirmationMeansNotReceived() {
  return false;
}
