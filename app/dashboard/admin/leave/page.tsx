import { createServerSupabase } from "@/lib/supabase-server";
import { getProfileById } from "@/lib/profiles";
import { getLeaveRequests } from "@/lib/leave";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { AdminLeaveTable, AdminLeaveItem } from "@/components/leave/AdminLeaveTable";
import type { UserProfile } from "@/lib/types";

export const revalidate = 0; // Dynamic route

export default async function AdminLeavePage() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let profile: UserProfile | null = null;
  if (user) {
    profile = await getProfileById(user.id);
  }

  const rawRequests = await getLeaveRequests("all");
  const requests: AdminLeaveItem[] = rawRequests.map((r: any) => ({
    id: r.id,
    user_id: r.user_id,
    leave_type: r.leave_type,
    date_from: typeof r.date_from === "string" ? r.date_from : new Date(r.date_from).toISOString(),
    date_to: typeof r.date_to === "string" ? r.date_to : new Date(r.date_to).toISOString(),
    remarks: r.remarks,
    status: r.status,
    admin_comment: r.admin_comment,
    created_at: r.created_at ? new Date(r.created_at).toISOString() : undefined,
    profile: r.profile || r.profiles,
  }));

  const activeProfile: UserProfile = profile || {
    id: user?.id || "demo-admin",
    employee_id: "ADM-001",
    email: user?.email || "admin@dayflow.dev",
    full_name: "Admin User",
    role: "admin",
    phone: null,
    address: null,
    job_title: "HR Administrator",
    department: "Human Resources",
    date_joined: new Date().toISOString(),
    profile_picture_url: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  return (
    <DashboardShell role="admin" profile={activeProfile} pageTitle="Leave Approvals">
      <div className="max-w-6xl mx-auto space-y-6">
        <AdminLeaveTable initialRequests={requests} />
      </div>
    </DashboardShell>
  );
}
