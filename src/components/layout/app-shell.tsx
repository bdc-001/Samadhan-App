"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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
  { href: "/overview", label: "Overview", icon: LayoutDashboard },
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/cases", label: "My cases", icon: ClipboardList },
  { href: "/actions", label: "Action centre", icon: Inbox },
  { href: "/assistant", label: "AI representative", icon: MessageSquare },
  { href: "/connections", label: "Connections", icon: Plug },
  { href: "/activity", label: "Activity", icon: Activity },
  { href: "/settings", label: "Settings", icon: Settings },
];

const mobile = [
  { href: "/overview", label: "Overview", icon: LayoutDashboard },
  { href: "/cases", label: "Claims", icon: ClipboardList },
  { href: "/actions", label: "Actions", icon: Inbox },
  { href: "/settings", label: "Profile", icon: CircleUser },
];

export function AppShell({
  children,
  actionCount = 0,
  hindi = false,
}: {
  children: React.ReactNode;
  actionCount?: number;
  hindi?: boolean;
}) {
  const pathname = usePathname();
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
          <SamadhanLogo size={32} hindi={hindi} withWordmark />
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
                <span>{item.label}</span>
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
        <p className="type-caption" style={{ color: "var(--muted)", marginTop: 24 }}>
          Independent consumer assistance. Not a government service.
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
          <p className="type-body-md" style={{ margin: 0, color: "var(--muted)" }}>
            Your money. Your rights. Our responsibility.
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
              {item.label}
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
