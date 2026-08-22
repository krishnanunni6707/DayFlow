import { redirect, notFound } from "next/navigation";
import type { Metadata } from "next";
import { createServerSupabase, createServiceRoleSupabase } from "@/lib/supabase-server";
import { getProfileById } from "@/lib/profiles";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ProfileClientView } from "@/components/profile/ProfileClientView";
import prisma from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Employee Profile | Dayflow HRMS",
};

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: targetId } = await params;
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const viewerProfile = await getProfileById(user.id);
  if (!viewerProfile) redirect("/verify-email");

  const isSelf = targetId === user.id;
  const isAdmin = viewerProfile.role === "admin";

  if (!isSelf && !isAdmin) {
    // Non-admin trying to access another profile
    redirect(`/profile/${user.id}`);
  }

  const targetProfile = await getProfileById(targetId);
  if (!targetProfile) notFound();

  // Fetch target profile documents
  let documents: any[] = [];
  try {
    documents = await prisma.document.findMany({
      where: { user_id: targetId },
      orderBy: { uploaded_at: "desc" },
    });
  } catch {
    const serviceSupabase = createServiceRoleSupabase();
    const { data } = await serviceSupabase
      .from("documents")
      .select("*")
      .eq("user_id", targetId);
    documents = data || [];
  }

  // Fetch target profile salary
  let payroll: any = null;
  try {
    payroll = await prisma.payroll.findFirst({
      where: { user_id: targetId },
      orderBy: { effective_date: "desc" },
    });
  } catch {
    const serviceSupabase = createServiceRoleSupabase();
    const { data } = await serviceSupabase
      .from("payroll")
      .select("*")
      .eq("user_id", targetId)
      .maybeSingle();
    payroll = data;
  }

  return (
    <DashboardShell
      role={viewerProfile.role}
      profile={viewerProfile}
      pageTitle={`Profile — ${targetProfile.full_name || targetProfile.employee_id}`}
    >
      <ProfileClientView
        initialProfile={targetProfile}
        initialDocuments={documents}
        initialPayroll={payroll}
        viewerRole={viewerProfile.role}
        isSelf={isSelf}
      />
    </DashboardShell>
  );
}
