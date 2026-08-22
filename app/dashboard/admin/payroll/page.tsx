import { createServerSupabase } from "@/lib/supabase-server";
import { getProfileById } from "@/lib/profiles";
import { getAllPayrolls, PayrollRecord } from "@/lib/payroll";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { AdminPayrollTable } from "@/components/payroll/AdminPayrollTable";
import type { UserProfile } from "@/lib/types";

export const revalidate = 0; // Dynamic route

export default async function AdminPayrollPage() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let profile: UserProfile | null = null;
  if (user) {
    profile = await getProfileById(user.id);
  }

  const records: PayrollRecord[] = await getAllPayrolls();

  const activeProfile: UserProfile = profile || {
    id: user?.id || "demo-admin",
    employee_id: "ADM-001",
    email: user?.email || "admin@dayflow.dev",
    full_name: "Admin User",
    role: "admin",
    phone: null,
    address: null,
    job_title: "Payroll Manager",
    department: "Human Resources",
    date_joined: new Date().toISOString(),
    profile_picture_url: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  return (
    <DashboardShell role="admin" profile={activeProfile} pageTitle="Payroll Management">
      <div className="max-w-6xl mx-auto space-y-6">
        <AdminPayrollTable initialRecords={records} />
      </div>
    </DashboardShell>
  );
}
