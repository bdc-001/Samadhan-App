"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { t } from "@/lib/copy";
import {
  Activity,
  CircleUser,
  ClipboardList,
  Compass,
  Inbox,
  LayoutDashboard,
  MessageSquare,
  Plug,
  Settings,
} from "lucide-react";
import { SamadhanLogo } from "@/components/brand/logo";

const primary = [
  { href: "/overview", label: "overview", icon: LayoutDashboard },
  { href: "/discover", label: "discover", icon: Compass },
  { href: "/cases", label: "cases", icon: ClipboardList },
  { href: "/actions", label: "actions", icon: Inbox },
  { href: "/assistant", label: "assistant", icon: MessageSquare },
  { href: "/connections", label: "connections", icon: Plug },
  { href: "/activity", label: "activity", icon: Activity },
  { href: "/settings", label: "settings", icon: Settings },
] as const;

const mobile = [
  { href: "/overview", label: "overview", icon: LayoutDashboard },
  { href: "/cases", label: "claims", icon: ClipboardList },
  { href: "/actions", label: "actionShort", icon: Inbox },
  { href: "/settings", label: "profile", icon: CircleUser },
] as const;

export function AppShell({
  children,
  actionCount = 0,
  hindi = false,
  language,
}: {
  children: React.ReactNode;
  actionCount?: number;
  hindi?: boolean;
  language?: string;
}) {
  const pathname = usePathname();
  const lang = language ?? (hindi ? "hi" : "en");
  const useHindi = lang === "hi";
  useEffect(() => {
    document.documentElement.lang = useHindi ? "hi" : "en";
  }, [useHindi]);
  return (
    <div style={{ minHeight: "100vh", display: "flex", background: "var(--canvas)" }}>
      <aside
        className="sam-sidebar"
        style={{
          width: "var(--sidebar-width)",
          flexShrink: 0,
          borderRight: "1px solid var(--line)",
          background: "var(--surface)",
          padding: 16,
          position: "sticky",
          top: 0,
          height: "100vh",
        }}
      >
        <Link href="/overview" style={{ textDecoration: "none", display: "block", marginBottom: 24 }}>
          <SamadhanLogo size={32} hindi={useHindi} withWordmark />
        </Link>
        <nav aria-label="Primary" style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {primary.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  height: 40,
                  padding: "0 12px",
                  borderRadius: "var(--radius-md)",
                  textDecoration: "none",
                  color: active ? "var(--primary)" : "var(--secondary)",
                  background: active ? "var(--primary-soft)" : "transparent",
                  fontSize: 14,
                  fontWeight: 500,
                }}
              >
                <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
                <span className={useHindi ? "font-hindi" : undefined}>{t(lang, item.label)}</span>
                {item.href === "/actions" && actionCount > 0 ? (
                  <span
                    style={{
                      marginLeft: "auto",
                      minWidth: 20,
                      height: 20,
                      borderRadius: "var(--radius-xs)",
                      background: "var(--warning-soft)",
                      color: "var(--warning)",
                      fontSize: 12,
                      fontWeight: 500,
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: "0 6px",
                    }}
                  >
                    {actionCount}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>
        <p className={`type-caption${useHindi ? " font-hindi" : ""}`} style={{ color: "var(--muted)", marginTop: 24 }}>
          {t(lang, "independent")}
        </p>
      </aside>
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        <header
          style={{
            height: "var(--header-height)",
            borderBottom: "1px solid var(--line-divider)",
            display: "flex",
            alignItems: "center",
            padding: "0 var(--page-padding)",
            background: "var(--canvas)",
            position: "sticky",
            top: 0,
            zIndex: 20,
          }}
        >
          <p className={`type-body-md${useHindi ? " font-hindi" : ""}`} style={{ margin: 0, color: "var(--muted)" }}>
            {t(lang, "tagline")}
          </p>
        </header>
        <main className="sam-page" style={{ flex: 1, paddingBottom: 96 }}>
          {children}
        </main>
      </div>
      <nav
        className="sam-mobile-nav"
        aria-label="Mobile"
        style={{
          display: "none",
          position: "fixed",
          left: 0,
          right: 0,
          bottom: 0,
          height: "calc(64px + env(safe-area-inset-bottom))",
          paddingBottom: "env(safe-area-inset-bottom)",
          background: "var(--surface)",
          borderTop: "1px solid var(--line)",
          zIndex: 20,
        }}
      >
        {mobile.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 4,
                textDecoration: "none",
                color: active ? "var(--primary)" : "var(--muted)",
                fontSize: 12,
                fontWeight: 500,
                minHeight: 44,
              }}
            >
              <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
              <span className={useHindi ? "font-hindi" : undefined}>{t(lang, item.label)}</span>
            </Link>
          );
        })}
      </nav>
      <style>{`
        @media (max-width: 1023px) {
          .sam-sidebar { display: none !important; }
          .sam-mobile-nav { display: flex !important; }
        }
      `}</style>
    </div>
  );
}
