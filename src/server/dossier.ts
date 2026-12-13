export type DossierFact = { field: string; value: string; source_message_id: string };
export type DossierInput = {
  caseRef: string;
  organisation: string;
  transactionId: string;
  issue: string;
  amount: number;
  primaryChannel: string;
  secondaryChannel: string;
  externalChannel: string;
  facts: DossierFact[];
};

export function buildDossierText(input: DossierInput) {
  const facts = input.facts.length
    ? input.facts.map((fact) => `- ${fact.field}: ${fact.value} (source ${fact.source_message_id})`).join("\n")
    : "- No sourced facts are on file.";
  return [
    "Samadhan grievance dossier",
    `Case ${input.caseRef}`,
    "",
    "This dossier is prepared for your review. Samadhan has not submitted it to any portal, regulator, or organisation.",
    "",
    `Organisation: ${input.organisation}`,
    `Transaction: ${input.transactionId}`,
    `Issue: ${input.issue}`,
    `Amount still outstanding: ₹${input.amount.toLocaleString("en-IN")}`,
    "",
    "Facts from the case record",
    facts,
    "",
    "Requested resolution",
    "Credit the outstanding amount to the original payment method and share the refund reference.",
    "",
    "Channels recorded for this organisation",
    `Primary: ${input.primaryChannel}`,
    `Secondary: ${input.secondaryChannel}`,
    `External, if you later approve a formal step: ${input.externalChannel}`,
    "",
    "Samadhan is an independent consumer assistance platform. It is not a government service.",
  ].join("\n");
}
