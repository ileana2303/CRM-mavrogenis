"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { SIDEBAR_COOKIE } from "@/lib/constants";
import { el } from "@/lib/i18n/el";
import type { Session } from "@/server/auth/jwt";
import { NavLinks } from "./nav-links";
import { PwaRegister } from "./pwa-register";
import { Icon } from "./icons";
import { LastDoctorSync } from "./last-doctor-sync";
import { UserMenu } from "./user-menu";

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`leading-tight font-extrabold tracking-tight text-brand-700 ${compact ? "text-base" : "text-2xl"}`}
    >
      <span className="block">{el.app.brand1}</span>
      <span className="block text-accent-600">{el.app.brand2}</span>
    </div>
  );
}

const STORAGE_KEY = "de-crm.sidebar";

function remember(collapsed: boolean) {
  const v = collapsed ? "collapsed" : "expanded";
  document.cookie = `${SIDEBAR_COOKIE}=${v}; path=/; max-age=31536000; samesite=lax`;
  try {
    localStorage.setItem(STORAGE_KEY, v);
  } catch {
    /* private mode etc. */
  }
}

/**
 * Tablet/desktop shell with a toggleable sidebar (full 240px ↔ 88px icon rail).
 * Default: collapsed below 1024px (iPad Air 11" portrait), expanded from 1024px (iPad Air 13").
 * The choice is remembered per device in a cookie (server-rendered) – `initialCollapsed` comes from it.
 */
export function AppShell({
  session,
  initialCollapsed,
  lastDoctorId,
  children,
}: {
  session: Session;
  initialCollapsed: boolean | null;
  lastDoctorId?: string | null;
  children: ReactNode;
}) {
  const roleLabel = el.enums.role[session.role];
  const [collapsed, setCollapsed] = useState(initialCollapsed ?? false);
  const today = new Date().toLocaleDateString("el-GR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  // no cookie yet: take the old localStorage choice (one-time migration) or the screen-width default
  useEffect(() => {
    if (initialCollapsed !== null) return;
    let next = window.innerWidth < 1024;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "collapsed" || saved === "expanded")
        next = saved === "collapsed";
    } catch {
      /* ignore */
    }
    setCollapsed(next);
    remember(next);
  }, [initialCollapsed]);

  const toggle = () => {
    const next = !collapsed;
    setCollapsed(next);
    remember(next);
  };

  return (
    <div
      className={`min-h-dvh md:grid transition-[grid-template-columns] duration-200 ${collapsed ? "md:grid-cols-[88px_1fr]" : "md:grid-cols-[240px_1fr]"}`}
    >
      <aside
        className={`hidden md:flex flex-col gap-5 glass border-y-0 border-l-0 border-r border-r-white/70 sticky top-0 h-dvh overflow-x-hidden ${collapsed ? "items-center px-2 py-5" : "p-5"}`}
      >
        {/* same header height in both states so the menu never moves */}
        <div
          className={`flex items-center h-11 w-full ${collapsed ? "justify-center" : "justify-end"}`}
        >
          <button
            type="button"
            onClick={toggle}
            aria-expanded={!collapsed}
            aria-label={collapsed ? el.app.expandMenu : el.app.collapseMenu}
            title={collapsed ? el.app.expandMenu : el.app.collapseMenu}
            className="btn-ghost min-h-11 min-w-11 px-0 text-brand-700"
          >
            {collapsed ? (
              <Icon.chevronsRight size={20} />
            ) : (
              <Icon.chevronsLeft size={20} />
            )}
          </button>
        </div>

        <NavLinks
          role={session.role}
          variant="side"
          compact={collapsed}
          lastDoctorId={lastDoctorId}
        />
      </aside>

      <div className="flex flex-col min-h-dvh min-w-0">
        {/* phone header */}
        <header className="md:hidden sticky top-0 z-20 glass border-x-0 border-t-0 px-4 py-2 flex items-center justify-between">
          <Brand compact />
          <UserMenu name={session.fullName} role={roleLabel} compact />
        </header>

        {/* tablet/desktop top bar: fixed height in both sidebar states */}
        <header className="hidden md:flex sticky top-0 z-20 glass border-x-0 border-t-0 px-6 h-16 items-center justify-between text-sm">
          <span className="text-[var(--muted)] capitalize truncate">
            {today}
          </span>
          <UserMenu name={session.fullName} role={roleLabel} />
        </header>

        <main className="flex-1 px-4 py-4 md:px-6 md:py-5 lg:px-4 lg:py-4 max-w-8xl w-full mx-auto pb-24 md:pb-8">
          {children}
        </main>

        <nav className="md:hidden fixed bottom-0 inset-x-0 z-20 glass border-x-0 border-b-0 pb-[env(safe-area-inset-bottom)]">
          <NavLinks
            role={session.role}
            variant="bottom"
            lastDoctorId={lastDoctorId}
          />
        </nav>
      </div>
      <PwaRegister />
      <LastDoctorSync />
    </div>
  );
}

export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center p-6">
      <Link href="/" className="mb-8">
        <Brand />
      </Link>
      {children}
      <PwaRegister />
    </div>
  );
}
