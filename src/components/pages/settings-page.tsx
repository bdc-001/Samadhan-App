"use client";

import { useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { postJson, useAppState } from "@/components/app-data";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { t } from "@/lib/copy";

export function SettingsPage() {
  const { state, loading, setState } = useAppState();
  const [saved, setSaved] = useState("");
  if (loading || !state) return <div className="sam-page"><PageSkeleton label="Loading settings" /></div>;

  async function save(body: Record<string, unknown>) {
    setState(await postJson("/api/settings", body));
    setSaved("Settings saved");
  }

  return (
    <AppShell actionCount={state.ledger.needsInput} hindi={state.user.language === "hi"} language={state.user.language}>
      <div className="sam-sections">
        <h1 className="type-h1" style={{ margin: 0 }}>
          {t(state.user.language, "settings")}
        </h1>
        <section className="sam-card sam-stack">
          <h2 className="type-h3" style={{ margin: 0 }}>
            {t(state.user.language, "autonomy")}
          </h2>
          <p className="type-body-md" style={{ color: "var(--muted)" }}>
            Discovery finds claims and recommends actions. Assisted mode asks before each outbound message. Autonomous mode can send routine follow-ups inside an approved mandate.
          </p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {[
              ["discovery", "Discovery"],
              ["assisted", "Assisted"],
              ["autonomous", "Autonomous"],
            ].map(([value, label]) => (
              <Button key={value} type="button" variant={state.user.autonomyMode === value ? "primary" : "secondary"} onClick={() => void save({ autonomyMode: value })}>
                {label}
              </Button>
            ))}
          </div>
        </section>
        <section className="sam-card sam-stack">
          <h2 className="type-h3" style={{ margin: 0 }}>
            {t(state.user.language, "language")}
          </h2>
          <p className="type-body-md" style={{ color: "var(--muted)", margin: 0 }}>
            {t(state.user.language, "languageHelp")}
          </p>
          <div style={{ display: "flex", gap: 8 }}>
            <Button type="button" variant={state.user.language === "en" ? "primary" : "secondary"} onClick={() => void save({ language: "en" })}>
              English
            </Button>
            <Button type="button" variant={state.user.language === "hi" ? "primary" : "secondary"} onClick={() => void save({ language: "hi" })}>
              Hindi
            </Button>
          </div>
        </section>
        <section className="sam-card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16 }}>
          <div>
            <h2 className="type-h3" style={{ margin: 0 }}>
              {t(state.user.language, "notifications")}
            </h2>
            <p className="type-body-md" style={{ color: "var(--muted)" }}>
              Keep case updates visible in the action centre.
            </p>
          </div>
          <Switch checked={state.user.notifications} onCheckedChange={(value) => void save({ notifications: value === true })} />
        </section>
        <section className="sam-card sam-stack">
          <h2 className="type-h3" style={{ margin: 0 }}>
            {t(state.user.language, "privacy")}
          </h2>
          <p className="type-body-md">
            Samadhan keeps the records needed for each case. Private mailbox data is not used for advertising or sold to third parties.
          </p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Button type="button" variant="secondary" onClick={() => void postJson("/api/outreach/stop").then(setState)}>
              {t(state.user.language, "stopOutreach")}
            </Button>
            <Button type="button" variant="destructive" onClick={() => void postJson("/api/data/delete").then(setState)}>
              {t(state.user.language, "deleteData")}
            </Button>
          </div>
        </section>
        {saved ? <Alert tone="success" title={t(state.user.language, "settingsSaved")} /> : null}
        <p className="type-body-md">
          <Link href="/evaluation">Open evaluation</Link>
          {" · "}
          <Link href="/design-system">Open design system</Link>
          {" · "}
          <Link href="/activity">Activity</Link>
          {" · "}
          <Link href="/connections">Connections</Link>
          {" · "}
          <Link href="/assistant">AI representative</Link>
          {" · "}
          <Link href="/discover">Discover</Link>
        </p>
      </div>
    </AppShell>
  );
}
