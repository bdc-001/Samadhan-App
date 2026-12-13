"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Money } from "@/components/ui/money";

export type HumanRequestView = {
  id: string;
  case_id: string;
  question: string;
  reason: string;
  input_type: string;
  options: string[];
  organisation?: string;
  amount?: number;
  case_ref?: string;
};

const optionLabels: Record<string, string> = {
  not_received: "No, I haven't received it",
  fully_received: "Yes, I received the full amount",
  partially_received: "I received only part of it",
  unsure: "I'm not sure",
  approve: "Approve this action",
  decline: "Do not approve",
  document_added: "I have added the document",
  document_missing: "I do not have this document",
};

export function HumanRequest({
  request,
  onSubmit,
  busy,
}: {
  request: HumanRequestView;
  onSubmit: (value: string) => Promise<void> | void;
  busy?: boolean;
}) {
  const [value, setValue] = useState(request.options[0] ?? "");
  return (
    <section
      style={{
        background: "var(--warning-soft)",
        color: "var(--ink)",
        border: "1px solid var(--line)",
        borderRadius: "var(--radius-lg)",
        padding: "var(--card-padding)",
      }}
    >
      <p className="type-overline" style={{ margin: 0, color: "var(--warning)" }}>
        Over to you
      </p>
      <h2 className="type-h3" style={{ margin: "8px 0 0" }}>
        One thing we need from you.
      </h2>
      <p className="type-body-md" style={{ margin: "8px 0 0", color: "var(--muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
        {request.organisation ?? "Claim"}
        {request.case_ref ? ` · ${request.case_ref}` : ""}
        {typeof request.amount === "number" ? (
          <>
            {" "}
            · <Money amount={request.amount} size={14} />
          </>
        ) : null}
      </p>
      <p className="type-body-lg" style={{ margin: "12px 0 0" }}>
        {request.question}
      </p>
      <div role="radiogroup" aria-label={request.question} style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 16 }}>
        {request.options.map((option) => {
          const selected = value === option;
          return (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setValue(option)}
              style={{
                minHeight: 44,
                padding: "0 16px",
                borderRadius: "var(--radius-md)",
                border: selected ? "1px solid var(--primary)" : "1px solid var(--line-control)",
                background: selected ? "var(--surface)" : "var(--surface)",
                color: "var(--ink)",
                fontSize: 14,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {optionLabels[option] ?? option}
            </button>
          );
        })}
      </div>
      <p className="type-caption" style={{ margin: "12px 0 16px", color: "var(--warning)" }}>
        {request.reason}
      </p>
      <Button type="button" disabled={busy || !value} onClick={() => onSubmit(value)}>
        {busy ? "Saving response..." : "Submit response"}
      </Button>
    </section>
  );
}
