"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function FileUpload({ caseId, onUploaded }: { caseId: string; onUploaded: () => void }) {
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  return (
    <div
      style={{
        minHeight: 120,
        border: "1px dashed var(--line-control)",
        borderRadius: "var(--radius-md)",
        padding: 16,
        background: "var(--surface-warm)",
      }}
    >
      <label className="type-label" htmlFor={`upload-${caseId}`}>
        Supporting documents
      </label>
      <p className="type-caption" style={{ color: "var(--muted)" }}>
        PDF, image, or text up to 20 MB. Files stay attached to this case.
      </p>
      <input
        id={`upload-${caseId}`}
        type="file"
        onChange={async (event) => {
          const file = event.target.files?.[0];
          if (!file) return;
          if (file.size > 20 * 1024 * 1024) {
            setError("This file is larger than 20 MB.");
            return;
          }
          setError("");
          setStatus("Uploading document");
          const body = new FormData();
          body.set("file", file);
          const response = await fetch(`/api/cases/${caseId}/upload`, { method: "POST", body });
          if (!response.ok) {
            const payload = await response.json().catch(() => ({ error: "Upload failed" }));
            setError(payload.error ?? "Upload failed");
            setStatus("");
            return;
          }
          setStatus("Evidence added");
          onUploaded();
        }}
      />
      {status ? <p className="type-caption">{status}</p> : null}
      {error ? (
        <p className="type-caption" style={{ color: "var(--danger)" }}>
          {error}
        </p>
      ) : null}
      <div style={{ marginTop: 8 }}>
        <Button type="button" variant="secondary" size="sm" onClick={() => document.getElementById(`upload-${caseId}`)?.click()}>
          Choose file
        </Button>
      </div>
    </div>
  );
}
