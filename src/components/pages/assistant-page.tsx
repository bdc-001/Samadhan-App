"use client";

import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { postJson, useAppState } from "@/components/app-data";
import { Button } from "@/components/ui/button";
import { TextArea } from "@/components/ui/field";
import { PageSkeleton } from "@/components/ui/skeleton";
import { t } from "@/lib/copy";

export function AssistantPage() {
  const { state, loading } = useAppState();
  const [message, setMessage] = useState("");
  const [thread, setThread] = useState<{ role: "user" | "agent"; text: string }[]>([]);
  const [busy, setBusy] = useState(false);
  if (loading || !state) return <div className="sam-page"><PageSkeleton label="Opening your recovery representative" /></div>;
  return (
    <AppShell actionCount={state.ledger.needsInput} hindi={state.user.language === "hi"} language={state.user.language}>
      <div style={{ maxWidth: "var(--reading-max)" }} className="sam-sections">
        <div>
          <h1 className="type-h1" style={{ margin: 0 }}>
            {t(state.user.language, "assistant")}
          </h1>
          <p className="type-body-md" style={{ color: "var(--muted)" }}>
            Your recovery representative
          </p>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          {thread.map((item, index) => (
            <div
              key={`${item.role}-${index}`}
              style={{
                background: item.role === "user" ? "var(--primary-soft)" : "transparent",
                borderRadius: 12,
                padding: item.role === "user" ? 16 : 0,
                whiteSpace: "pre-wrap",
              }}
            >
              <p className="type-body-md" style={{ margin: 0 }}>
                {item.text}
              </p>
            </div>
          ))}
        </div>
        <form
          className="sam-card"
          onSubmit={async (event) => {
            event.preventDefault();
            if (!message.trim()) return;
            const outgoing = message.trim();
            setThread((current) => [...current, { role: "user", text: outgoing }]);
            setMessage("");
            setBusy(true);
            try {
              const result = (await postJson("/api/assistant", { message: outgoing })) as { reply: string };
              setThread((current) => [...current, { role: "agent", text: result.reply }]);
            } catch (error) {
              setThread((current) => [...current, { role: "agent", text: error instanceof Error ? error.message : "The request failed." }]);
            } finally {
              setBusy(false);
            }
          }}
        >
          <label className="type-label" htmlFor="assistant-message">
            Ask Samadhan
          </label>
          <TextArea
            id="assistant-message"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="What happened with my Amazon refund?"
            style={{ marginTop: 8, minHeight: 80 }}
          />
          <div style={{ marginTop: 12 }}>
            <Button type="submit" disabled={busy}>
              {busy ? "Checking your cases..." : "Send"}
            </Button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
