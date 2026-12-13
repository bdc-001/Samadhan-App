const labels: Record<string, string> = {
  discovered: "Discovered",
  investigating: "Investigating",
  needs_input: "Needs your input",
  ready_for_approval: "Ready for approval",
  recovery_in_progress: "Recovery in progress",
  awaiting_response: "Awaiting response",
  escalated: "Escalated",
  refund_initiated: "Refund initiated",
  recovered: "Recovered",
  unsuccessful: "Unsuccessful",
  paused: "Paused",
  closed: "Closed",
  already_resolved: "Already resolved",
};

const tones: Record<string, { bg: string; fg: string }> = {
  discovered: { bg: "var(--info-soft)", fg: "var(--info)" },
  investigating: { bg: "var(--info-soft)", fg: "var(--info)" },
  needs_input: { bg: "var(--warning-soft)", fg: "var(--warning)" },
  ready_for_approval: { bg: "var(--warning-soft)", fg: "var(--warning)" },
  recovery_in_progress: { bg: "var(--primary-soft)", fg: "var(--primary)" },
  awaiting_response: { bg: "var(--secondary-soft)", fg: "var(--secondary)" },
  escalated: { bg: "var(--tertiary-soft)", fg: "var(--on-tertiary-soft)" },
  refund_initiated: { bg: "var(--info-soft)", fg: "var(--info)" },
  recovered: { bg: "var(--success-soft)", fg: "var(--success)" },
  unsuccessful: { bg: "var(--danger-soft)", fg: "var(--danger)" },
  paused: { bg: "var(--surface-muted)", fg: "var(--muted)" },
  closed: { bg: "var(--surface-muted)", fg: "var(--muted)" },
  already_resolved: { bg: "var(--success-soft)", fg: "var(--success)" },
};

const hindiLabels: Record<string, string> = {
  discovered: "मिला",
  investigating: "जाँच जारी",
  needs_input: "आपकी जानकारी चाहिए",
  ready_for_approval: "स्वीकृति के लिए तैयार",
  recovery_in_progress: "वसूली जारी",
  awaiting_response: "उत्तर की प्रतीक्षा",
  escalated: "आगे बढ़ाया गया",
  refund_initiated: "रिफंड शुरू",
  recovered: "प्राप्त",
  unsuccessful: "असफल",
  paused: "रोका गया",
  closed: "बंद",
  already_resolved: "पहले से हल",
};

export function StatusTag({ status, language }: { status: string; language?: string }) {
  const tone = tones[status] ?? tones.investigating;
  const label = language === "hi" ? (hindiLabels[status] ?? labels[status] ?? status) : (labels[status] ?? status);
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        height: 24,
        padding: "0 8px",
        borderRadius: "var(--radius-xs)",
        background: tone.bg,
        color: tone.fg,
        fontSize: 12,
        fontWeight: 500,
        lineHeight: "18px",
        whiteSpace: "nowrap",
      }}
    >
      {label}
    </span>
  );
}

export function statusLabel(status: string) {
  return labels[status] ?? status;
}
