import { createServerSupabase } from "@/lib/supabase-server";
import { getProfileById } from "@/lib/profiles";
import { getLeaveRequests } from "@/lib/leave";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { LeaveForm } from "@/components/leave/LeaveForm";
import { LeaveList, LeaveItem } from "@/components/leave/LeaveList";
import type { UserProfile } from "@/lib/types";

export const revalidate = 0; // Dynamic route

export default async function EmployeeLeavePage() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let profile: UserProfile | null = null;
  let requests: LeaveItem[] = [];

  if (user) {
    profile = await getProfileById(user.id);
    const rawRequests = await getLeaveRequests("self", user.id);
    requests = rawRequests.map((r: any) => ({
      id: r.id,
      leave_type: r.leave_type,
      date_from: typeof r.date_from === "string" ? r.date_from : new Date(r.date_from).toISOString(),
      date_to: typeof r.date_to === "string" ? r.date_to : new Date(r.date_to).toISOString(),
      remarks: r.remarks,
      status: r.status,
      admin_comment: r.admin_comment,
      created_at: r.created_at ? new Date(r.created_at).toISOString() : undefined,
    }));
  }

  const activeProfile: UserProfile = profile || {
    id: user?.id || "demo-user",
    employee_id: "EMP-001",
    email: user?.email || "employee@dayflow.dev",
    full_name: "Employee User",
    role: "employee",
    phone: null,
    address: null,
    job_title: "Team Member",
    department: "Engineering",
    date_joined: new Date().toISOString(),
    profile_picture_url: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  return (
    <DashboardShell role="employee" profile={activeProfile} pageTitle="Leave Management">
      <div className="max-w-5xl mx-auto space-y-6">
        <LeaveForm />
        <LeaveList requests={requests} />
      </div>
    </DashboardShell>
  );
}
