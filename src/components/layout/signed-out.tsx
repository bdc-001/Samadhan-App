"use client";

import { useEffect, useState } from "react";
import { SamadhanLogo } from "@/components/brand/logo";
import { t } from "@/lib/copy";

export function SignedOut() {
  const [language, setLanguage] = useState("en");
  useEffect(() => {
    setLanguage(document.documentElement.lang === "hi" ? "hi" : "en");
  }, []);
  return (
    <div style={{ minHeight: "100vh", background: "var(--canvas)" }}>
      <header style={{ padding: "24px var(--page-padding)", borderBottom: "1px solid var(--line)" }}>
        <SamadhanLogo size={48} />
      </header>
      <main className="sam-page" style={{ maxWidth: 720 }}>
        <p className="type-overline" style={{ color: "var(--tertiary)" }}>
          {t(language, "independent")}
        </p>
        <h1 className="type-display-md" style={{ margin: "12px 0" }}>
          {t(language, "signedOutTitle")}
        </h1>
        <p className="type-body-lg" style={{ color: "var(--secondary)" }}>
          {t(language, "signedOutBody")}
        </p>
      </main>
    </div>
  );
}
