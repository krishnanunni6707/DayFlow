import React from "react";
import type { UserProfile, UserRole } from "@/lib/types";
import { Sidebar } from "./Sidebar";

// ---------------------------------------------------------------------------
// DashboardShell Props
// ---------------------------------------------------------------------------
// STABLE — do not change these prop names or types.
// All four team members render their pages inside this component.

export interface DashboardShellProps {
  /** The authenticated user's role — controls which Sidebar links are shown */
  role: UserRole;
  /** The authenticated user's profile — used for the header avatar / name */
  profile: UserProfile;
  /** Page content rendered in the main area */
  children: React.ReactNode;
  /** Optional title displayed in the top header bar */
  pageTitle?: string;
}

// ---------------------------------------------------------------------------
// DashboardShell
// ---------------------------------------------------------------------------
/**
 * Root layout shell for all dashboard pages.
 *
 * Structure:
 * ```
 * ┌──────────┬────────────────────────────┐
 * │          │  Header (pageTitle)        │
 * │  Sidebar │──────────────────────────  │
 * │          │  <children>                │
 * └──────────┴────────────────────────────┘
 * ```
 *
 * Usage:
 * ```tsx
 * <DashboardShell role="employee" profile={profile} pageTitle="My Dashboard">
 *   <YourPageContent />
 * </DashboardShell>
 * ```
 */
export function DashboardShell({
  role,
  profile,
  children,
  pageTitle,
}: DashboardShellProps) {
  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar — fixed left column */}
      <Sidebar role={role} profile={profile} />

      {/* Main content area */}
      <div className="flex flex-col flex-1 min-w-0 ml-64">
        {/* Top header */}
        <header className="sticky top-0 z-10 flex items-center justify-between h-14 px-6 bg-card border-b border-border shrink-0">
          <div className="flex items-center gap-3">
            {pageTitle && (
              <h1 className="text-base font-semibold text-foreground tracking-tight">
                {pageTitle}
              </h1>
            )}
          </div>

          {/* Right: Avatar + name */}
          <div className="flex items-center gap-3">
            <div className="flex flex-col items-end">
              <span className="text-sm font-medium text-foreground leading-none">
                {profile.full_name ?? profile.email}
              </span>
              <span className="text-xs text-muted-foreground capitalize">
                {profile.role}
              </span>
            </div>
            <div
              className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground text-sm font-semibold shrink-0"
              aria-hidden="true"
            >
              {(profile.full_name ?? profile.email).charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-6 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

export default DashboardShell;
