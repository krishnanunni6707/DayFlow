import { redirect, notFound } from "next/navigation";
import type { Metadata } from "next";
import { createServerSupabase } from "@/lib/supabase-server";
import { getProfileById } from "@/lib/profiles";
import { getAttendanceByRange, getTodayAttendance } from "@/lib/attendance";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { AttendanceClientView } from "@/components/attendance/AttendanceClientView";

export const metadata: Metadata = {
  title: "Employee Attendance | Dayflow HRMS",
};

export default async function AdminEmployeeAttendancePage({
  params,
}: {
  params: Promise<{ employeeId: string }>;
}) {
  const { employeeId: targetId } = await params;
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const viewerProfile = await getProfileById(user.id);
  if (!viewerProfile) redirect("/verify-email");

  const isSelf = targetId === user.id;

  // Server-side role check: only admin (or self) can view employee attendance page
  if (viewerProfile.role !== "admin" && !isSelf) {
    redirect("/attendance");
  }

  const targetProfile = await getProfileById(targetId);
  if (!targetProfile) notFound();

  const todayRecord = await getTodayAttendance(targetId);
  const thirtyDaysAgo = new Date(Date.now() - 30 * 86400_000);
  const rawRecords = await getAttendanceByRange(targetId, thirtyDaysAgo, new Date());

  const formattedRecords = (rawRecords || []).map((r: any) => ({
    id: r.id,
    user_id: r.user_id,
    date: r.date instanceof Date ? r.date.toISOString() : r.date,
    check_in: r.check_in ? new Date(r.check_in).toISOString() : null,
    check_out: r.check_out ? new Date(r.check_out).toISOString() : null,
    status: r.status,
    created_at: r.created_at ? new Date(r.created_at).toISOString() : null,
  }));

  const formattedToday = todayRecord
    ? {
        id: (todayRecord as any).id,
        user_id: (todayRecord as any).user_id,
        date: (todayRecord as any).date instanceof Date ? (todayRecord as any).date.toISOString() : (todayRecord as any).date,
        check_in: (todayRecord as any).check_in ? new Date((todayRecord as any).check_in).toISOString() : null,
        check_out: (todayRecord as any).check_out ? new Date((todayRecord as any).check_out).toISOString() : null,
        status: (todayRecord as any).status,
        created_at: (todayRecord as any).created_at ? new Date((todayRecord as any).created_at).toISOString() : null,
      }
    : null;

  return (
    <DashboardShell
      role={viewerProfile.role}
      profile={viewerProfile}
      pageTitle={`Attendance — ${targetProfile.full_name || targetProfile.employee_id}`}
    >
      <AttendanceClientView
        targetProfile={targetProfile}
        initialRecords={formattedRecords}
        initialTodayRecord={formattedToday}
        viewerRole={viewerProfile.role}
        isSelf={isSelf}
      />
    </DashboardShell>
  );
}
