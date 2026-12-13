"use client";

import { useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { SignedOut } from "@/components/layout/signed-out";
import { postJson, useAppState } from "@/components/app-data";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { TextInput } from "@/components/ui/field";
import { PageSkeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { t } from "@/lib/copy";

export function SettingsPage() {
  const { state, signedOut, loading, setState } = useAppState();
  const [saved, setSaved] = useState("");
  const [person, setPerson] = useState("");
  const [householdError, setHouseholdError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  if (loading) return <div className="sam-page"><PageSkeleton label="Loading settings" /></div>;
  if (signedOut || !state) return <SignedOut />;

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
            {t(state.user.language, "autonomyLead")}
          </p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {[
              ["discovery", "discoveryMode"],
              ["assisted", "assistedMode"],
              ["autonomous", "autonomousMode"],
            ].map(([value, label]) => (
              <Button key={value} type="button" variant={state.user.autonomyMode === value ? "primary" : "secondary"} onClick={() => void save({ autonomyMode: value })}>
                {t(state.user.language, label as "discoveryMode")}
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
        <section className="sam-card sam-stack">
          <h2 className="type-h3" style={{ margin: 0 }}>
            {t(state.user.language, "planTitle")}
          </h2>
          <p className="type-body-md" style={{ color: "var(--muted)", margin: 0 }}>
            {t(state.user.language, "planLead")}
          </p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Button type="button" variant={state.user.plan !== "household" ? "primary" : "secondary"} onClick={() => void save({ plan: "demonstration" })}>
              {t(state.user.language, "demonstrationPlan")}
            </Button>
            <Button type="button" variant={state.user.plan === "household" ? "primary" : "secondary"} onClick={() => void save({ plan: "household" })}>
              {t(state.user.language, "householdPlan")}
            </Button>
          </div>
        </section>
        <section className="sam-card sam-stack">
          <h2 className="type-h3" style={{ margin: 0 }}>
            {t(state.user.language, "householdTitle")}
          </h2>
          <p className="type-body-md" style={{ color: "var(--muted)", margin: 0 }}>
            {t(state.user.language, "householdLead")}
          </p>
          <form
            style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}
            onSubmit={async (event) => {
              event.preventDefault();
              setHouseholdError("");
              try {
                setState(await postJson("/api/household", { action: "member", displayName: person }));
                setPerson("");
                setSaved("Settings saved");
              } catch (error) {
                setHouseholdError(error instanceof Error ? error.message : "The person could not be added.");
              }
            }}
          >
            <TextInput
              aria-label={t(state.user.language, "personName")}
              placeholder={t(state.user.language, "personName")}
              value={person}
              onChange={(event) => setPerson(event.target.value)}
              style={{ maxWidth: 280 }}
            />
            <Button type="submit" variant="secondary">
              {t(state.user.language, "addPerson")}
            </Button>
          </form>
          {householdError ? <Alert tone="danger" title={householdError} /> : null}
          {(state.household?.members ?? []).map((member) => (
            <p key={member.id} className="type-body-md" style={{ margin: 0 }}>
              {member.displayName}
            </p>
          ))}
          <h3 className="type-h4" style={{ margin: 0 }}>
            {t(state.user.language, "sharedCases")}
          </h3>
          {(state.household?.shared ?? []).length === 0 ? (
            <p className="type-body-md" style={{ margin: 0, color: "var(--muted)" }}>
              {t(state.user.language, "hiddenCases")}
            </p>
          ) : (
            (state.household?.shared ?? []).map((item) => (
              <p key={item.id} className="type-body-md" style={{ margin: 0 }}>
                {item.organisation} · {item.caseRef}
              </p>
            ))
          )}
          <p className="type-caption" style={{ margin: 0, color: "var(--muted)" }}>
            {t(state.user.language, "hiddenCases")}: {state.household?.hiddenCount ?? 0}
          </p>
        </section>
        <section className="sam-card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16 }}>
          <div>
            <h2 className="type-h3" style={{ margin: 0 }}>
              {t(state.user.language, "notifications")}
            </h2>
            <p className="type-body-md" style={{ color: "var(--muted)" }}>
              {t(state.user.language, "notificationsLead")}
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
            {confirmDelete ? (
              <>
                <p className="type-body-md" style={{ margin: 0 }}>
                  {t(state.user.language, "deleteConfirm")}
                </p>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => {
                    setConfirmDelete(false);
                    void postJson("/api/data/delete").then(setState);
                  }}
                >
                  {t(state.user.language, "confirmDelete")}
                </Button>
                <Button type="button" variant="secondary" onClick={() => setConfirmDelete(false)}>
                  {t(state.user.language, "cancelDelete")}
                </Button>
              </>
            ) : (
              <Button type="button" variant="destructive" onClick={() => setConfirmDelete(true)}>
                {t(state.user.language, "deleteData")}
              </Button>
            )}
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
