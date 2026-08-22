import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { createServerSupabase } from "@/lib/supabase-server";
import { getProfileById, getEmployeesList } from "@/lib/profiles";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import AdminEmployeesClient from "@/components/employees/AdminEmployeesClient";
import type { UserProfile } from "@/lib/types";

export const metadata: Metadata = {
  title: "Employee Directory | Dayflow HRMS",
};

export const revalidate = 0;

export default async function AdminEmployeesPage() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const viewerProfile: UserProfile | null = await getProfileById(user.id);

  const role = (user.user_metadata?.role as string | undefined) ?? viewerProfile?.role ?? "employee";
  if (role !== "admin") {
    redirect("/dashboard/employee");
  }

  const activeProfile: UserProfile = viewerProfile || {
    id: user.id,
    employee_id: (user.user_metadata?.employee_id as string) || "ADM-001",
    email: user.email || "admin@dayflow.dev",
    full_name: (user.user_metadata?.full_name as string) || "Admin User",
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

  const { employees } = await getEmployeesList("", 1, 100);

  return (
    <DashboardShell role="admin" profile={activeProfile} pageTitle="Employee Directory">
      <AdminEmployeesClient initialEmployees={employees} adminProfile={activeProfile} />
    </DashboardShell>
  );
}
