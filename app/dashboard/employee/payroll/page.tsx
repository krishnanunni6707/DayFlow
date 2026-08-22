import { createServerSupabase } from "@/lib/supabase-server";
import { getProfileById } from "@/lib/profiles";
import { getPayrollByUserId, PayrollRecord } from "@/lib/payroll";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { PayrollView } from "@/components/payroll/PayrollView";
import type { UserProfile } from "@/lib/types";

export const revalidate = 0; // Dynamic route

export default async function EmployeePayrollPage() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let profile: UserProfile | null = null;
  let payroll: PayrollRecord | null = null;

  if (user) {
    profile = await getProfileById(user.id);
    payroll = await getPayrollByUserId(user.id);
  }

  const activeProfile: UserProfile = profile || {
    id: user?.id || "demo-user",
    employee_id: "EMP-001",
    email: user?.email || "employee@dayflow.dev",
    full_name: "Employee User",
    role: "employee",
    phone: null,
    address: null,
    job_title: "Software Engineer",
    department: "Engineering",
    date_joined: new Date().toISOString(),
    profile_picture_url: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  return (
    <DashboardShell role="employee" profile={activeProfile} pageTitle="My Payroll">
      <div className="max-w-5xl mx-auto space-y-6">
        <PayrollView payroll={payroll} />
      </div>
    </DashboardShell>
  );
}
