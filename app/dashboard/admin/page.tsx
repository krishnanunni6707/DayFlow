import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { createServerSupabase } from "@/lib/supabase-server";
import { getProfileById } from "@/lib/profiles";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import AdminDashboardClient from "./AdminDashboardClient";
import type { UserProfile } from "@/lib/types";

export const metadata: Metadata = {
  title: "Admin Dashboard",
};

/**
 * Admin Dashboard page — server component.
 *
 * Authenticates the user, verifies admin role, fetches the admin's own
 * profile from Prisma, then hands off to the client component for
 * interactive employee list + summary widgets.
 */
export default async function AdminDashboardPage() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const role = user.user_metadata?.role as string | undefined;
  if (role !== "admin") redirect("/dashboard/employee");

  // Fetch the admin's own profile
  const profile = await getProfileById(user.id);

  if (!profile) redirect("/verify-email");

  return (
    <DashboardShell role="admin" profile={profile} pageTitle="Admin Dashboard">
      <AdminDashboardClient adminProfile={profile} />
    </DashboardShell>
  );
}
