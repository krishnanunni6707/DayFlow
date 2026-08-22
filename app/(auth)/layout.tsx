import React from "react";

/**
 * Auth layout — a simple centered card wrapper for /signup, /login, /verify-email.
 * Does not use DashboardShell.
 */
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Top accent bar */}
      <div className="h-1 bg-primary w-full" />

      {/* Branding strip */}
      <header className="flex items-center gap-2.5 px-6 py-4 border-b border-border bg-card">
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary">
          <svg
            className="w-4 h-4 text-primary-foreground"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2.5}
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 6v6l4 2M12 2a10 10 0 100 20A10 10 0 0012 2z"
            />
          </svg>
        </div>
        <span className="font-semibold text-foreground tracking-tight">
          Dayflow <span className="text-muted-foreground font-normal">HRMS</span>
        </span>
      </header>

      {/* Content — vertically + horizontally centred */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-md">{children}</div>
      </main>

      <footer className="py-4 text-center text-xs text-muted-foreground border-t border-border">
        © {new Date().getFullYear()} Dayflow HRMS · All rights reserved
      </footer>
    </div>
  );
}
