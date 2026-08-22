import { createServerSupabase } from "@/lib/supabase-server";
import { getProfileById } from "@/lib/profiles";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ReportsView } from "@/components/reports/ReportsView";
import type { UserProfile } from "@/lib/types";

export const revalidate = 0; // Dynamic route

export default async function AdminReportsPage() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let profile: UserProfile | null = null;
  if (user) {
    profile = await getProfileById(user.id);
  }

  const activeProfile: UserProfile = profile || {
    id: user?.id || "demo-admin",
    employee_id: "ADM-001",
    email: user?.email || "admin@dayflow.dev",
    full_name: "Admin User",
    role: "admin",
    phone: null,
    address: null,
    job_title: "HR Director",
    department: "Human Resources",
    date_joined: new Date().toISOString(),
    profile_picture_url: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  return (
    <DashboardShell role="admin" profile={activeProfile} pageTitle="Analytics & Reports">
      <div className="max-w-6xl mx-auto space-y-6">
        <ReportsView />
      </div>
    </DashboardShell>
  );
}
