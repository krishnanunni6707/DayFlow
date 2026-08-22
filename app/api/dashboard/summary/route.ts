import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";
import { getProfileById } from "@/lib/profiles";
import type {
  ApiResponse,
  DashboardSummary,
  AttendanceSummary,
  LeaveSummary,
  PayrollSummary,
  ActivityFeedItem,
  UserProfile,
} from "@/lib/types";

/**
 * GET /api/dashboard/summary
 *
 * Returns aggregated dashboard data for the currently authenticated user.
 * Attendance, leave, and payroll values are placeholders until the respective
 * modules (Members 2–4) deliver their tables and logic.
 *
 * Response: ApiResponse<DashboardSummary>
 */
export async function GET(_request: NextRequest) {
  const supabase = await createServerSupabase();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json<ApiResponse>(
      { success: false, error: "Unauthorized.", code: "UNAUTHORIZED" },
      { status: 401 }
    );
  }

  // ── Profile ───────────────────────────────────────────────────────────────
  const userProfile = await getProfileById(user.id);

  if (!userProfile) {
    return NextResponse.json<ApiResponse>(
      { success: false, error: "Profile not found.", code: "PROFILE_NOT_FOUND" },
      { status: 404 }
    );
  }

  // ── Placeholder attendance (Member 2 will replace with real query) ────────
  const attendance: AttendanceSummary = {
    present_days: 20,
    absent_days: 1,
    half_days: 1,
    total_working_days: 22,
    today_status: "present",
  };

  // ── Placeholder leave (Member 3 will replace) ─────────────────────────────
  const leave: LeaveSummary = {
    total_leaves: 12,
    used_leaves: 3,
    pending_requests: 1,
    approved_requests: 2,
  };

  // ── Placeholder payroll (Member 4 will replace) ───────────────────────────
  const payroll: PayrollSummary = {
    last_payment_date: null,
    last_payment_amount: null,
    currency: "INR",
  };

  // ── Recent activity (static seed until event log table is created) ────────
  const recentActivity: ActivityFeedItem[] = [
    {
      id: "act-1",
      type: "attendance_check_in",
      description: "Checked in at 9:02 AM",
      timestamp: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: "act-2",
      type: "leave_approved",
      description: "Leave request for Aug 15 approved",
      timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: "act-3",
      type: "payroll_processed",
      description: "July payroll processed",
      timestamp: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    },
  ];

  const summary: DashboardSummary = {
    profile: userProfile,
    attendance,
    leave,
    payroll,
    recent_activity: recentActivity,
  };

  return NextResponse.json<ApiResponse<DashboardSummary>>(
    { success: true, data: summary },
    { status: 200 }
  );
}
