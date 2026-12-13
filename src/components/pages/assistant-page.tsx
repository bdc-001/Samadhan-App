"use client";

import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { SignedOut } from "@/components/layout/signed-out";
import { postJson, useAppState } from "@/components/app-data";
import { Button } from "@/components/ui/button";
import { TextArea } from "@/components/ui/field";
import { PageSkeleton } from "@/components/ui/skeleton";
import { t } from "@/lib/copy";

type SpeechHandle = {
  lang: string;
  start: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
};

export function AssistantPage() {
  const { state, signedOut, loading } = useAppState();
  const [message, setMessage] = useState("");
  const [thread, setThread] = useState<{ role: "user" | "agent"; text: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [speechNote, setSpeechNote] = useState("");
  if (loading) return <div className="sam-page"><PageSkeleton label="Opening your recovery representative" /></div>;
  if (signedOut || !state) return <SignedOut />;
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
          <div style={{ marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Button type="submit" disabled={busy}>
              {busy ? "Checking your cases..." : "Send"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={listening}
              onClick={() => {
                const recognitionWindow = window as Window & {
                  SpeechRecognition?: new () => SpeechHandle;
                  webkitSpeechRecognition?: new () => SpeechHandle;
                };
                const Ctor = recognitionWindow.SpeechRecognition ?? recognitionWindow.webkitSpeechRecognition;
                if (!Ctor) {
                  setSpeechNote(t(state.user.language, "speakUnavailable"));
                  return;
                }
                const recognition = new Ctor();
                recognition.lang = state.user.language === "hi" ? "hi-IN" : "en-IN";
                recognition.onresult = (event) => {
                  const transcript = event.results[0]?.[0]?.transcript ?? "";
                  if (transcript) setMessage(transcript);
                  setListening(false);
                };
                recognition.onerror = () => {
                  setListening(false);
                  setSpeechNote(t(state.user.language, "speakUnavailable"));
                };
                recognition.onend = () => setListening(false);
                setSpeechNote("");
                setListening(true);
                recognition.start();
              }}
            >
              {listening ? t(state.user.language, "listening") : t(state.user.language, "speak")}
            </Button>
          </div>
          {speechNote ? (
            <p className="type-caption" style={{ color: "var(--muted)" }}>
              {speechNote}
            </p>
          ) : null}
        </form>
      </div>
    </AppShell>
  );
}
