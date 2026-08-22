import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { createServerSupabase } from "@/lib/supabase-server";
import { getProfileById } from "@/lib/profiles";
import { getAttendanceByRange, getTodayAttendance } from "@/lib/attendance";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { AttendanceClientView } from "@/components/attendance/AttendanceClientView";

export const metadata: Metadata = {
  title: "My Attendance | Dayflow HRMS",
};

export default async function AttendancePage() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const profile = await getProfileById(user.id);
  if (!profile) redirect("/verify-email");

  const todayRecord = await getTodayAttendance(user.id);
  const thirtyDaysAgo = new Date(Date.now() - 30 * 86400_000);
  const rawRecords = await getAttendanceByRange(user.id, thirtyDaysAgo, new Date());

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
    <DashboardShell role={profile.role} profile={profile} pageTitle="My Attendance">
      <AttendanceClientView
        targetProfile={profile}
        initialRecords={formattedRecords}
        initialTodayRecord={formattedToday}
        viewerRole={profile.role}
        isSelf={true}
      />
    </DashboardShell>
  );
}
