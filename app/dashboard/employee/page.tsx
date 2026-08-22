import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { createServerSupabase } from "@/lib/supabase-server";
import { getProfileById } from "@/lib/profiles";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { DashboardCard } from "@/components/dashboard/DashboardCard";
import { ActivityFeed } from "@/components/dashboard/ActivityFeed";
import type { UserProfile, ActivityFeedItem } from "@/lib/types";

export const metadata: Metadata = {
  title: "My Dashboard",
};

// ---------------------------------------------------------------------------
// Inline icons (no icon package dependency)
// ---------------------------------------------------------------------------
function UserIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
    </svg>
  );
}
function ClockIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}
function CalendarIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5" />
    </svg>
  );
}
function BanknotesIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75" />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Sample activity (replaced by real data when event-log table exists)
// ---------------------------------------------------------------------------
const SAMPLE_ACTIVITY: ActivityFeedItem[] = [
  {
    id: "a1",
    type: "attendance_check_in",
    description: "Checked in at 9:02 AM",
    timestamp: new Date(Date.now() - 3 * 3600_000).toISOString(),
  },
  {
    id: "a2",
    type: "leave_approved",
    description: "Leave request for Aug 15 was approved",
    timestamp: new Date(Date.now() - 2 * 86400_000).toISOString(),
  },
  {
    id: "a3",
    type: "leave_request",
    description: "Submitted leave request for Sep 1–3",
    timestamp: new Date(Date.now() - 4 * 86400_000).toISOString(),
  },
  {
    id: "a4",
    type: "payroll_processed",
    description: "July 2026 salary processed",
    timestamp: new Date(Date.now() - 10 * 86400_000).toISOString(),
  },
];

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------
export default async function EmployeeDashboardPage() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  // Fetch profile
  const profile = await getProfileById(user.id);

  if (!profile) {
    // Profile not yet created by trigger — redirect to verify-email as safety
    redirect("/verify-email");
  }

  // Greeting based on time of day
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <DashboardShell
      role="employee"
      profile={profile}
      pageTitle="My Dashboard"
    >
      {/* Welcome */}
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-foreground">
          {greeting}, {profile.full_name?.split(" ")[0] ?? "there"} 👋
        </h2>
        <p className="text-sm text-muted-foreground mt-0.5">
          {profile.job_title ?? "Employee"} &middot; {profile.department ?? "Dayflow"} &middot; {profile.employee_id}
        </p>
      </div>

      {/* Quick-access card grid */}
      <section aria-labelledby="quick-access-heading">
        <h3
          id="quick-access-heading"
          className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3"
        >
          Quick Access
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {/* Profile card */}
          <DashboardCard
            title="My Profile"
            value={profile.full_name ?? "—"}
            subtitle={profile.job_title ?? "Update your details"}
            icon={<UserIcon />}
            href="/dashboard/employee/profile"
            status="neutral"
            statusLabel="View profile"
          />

          {/* Attendance card — placeholder values until Member 2 delivers */}
          <DashboardCard
            title="Attendance"
            value="20 / 22"
            subtitle="Days present this month"
            icon={<ClockIcon />}
            href="/dashboard/employee/attendance"
            status="success"
            statusLabel="Present today"
            trend={{ value: 2, label: "days remaining", direction: "neutral" }}
          />

          {/* Leave card — placeholder until Member 3 delivers */}
          <DashboardCard
            title="Leave Balance"
            value="9 days"
            subtitle="Remaining leave this year"
            icon={<CalendarIcon />}
            href="/dashboard/employee/leave"
            status="warning"
            statusLabel="1 pending request"
          />

          {/* Payroll card — placeholder until Member 4 delivers */}
          <DashboardCard
            title="Payroll"
            value="—"
            subtitle="Last payment details"
            icon={<BanknotesIcon />}
            href="/dashboard/employee/payroll"
            status="neutral"
            statusLabel="View payslip"
          />
        </div>
      </section>

      {/* Activity feed */}
      <section
        aria-labelledby="activity-heading"
        className="bg-card border border-border rounded-xl p-5"
      >
        <h3
          id="activity-heading"
          className="text-sm font-semibold text-foreground mb-4"
        >
          Recent Activity
        </h3>
        <ActivityFeed items={SAMPLE_ACTIVITY} limit={8} />
      </section>
    </DashboardShell>
  );
}
