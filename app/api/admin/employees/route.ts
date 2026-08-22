import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";
import { getEmployeesList } from "@/lib/profiles";
import type {
  ApiResponse,
  AdminEmployeeListResponse,
  UserProfile,
  UserRole,
} from "@/lib/types";

/**
 * GET /api/admin/employees
 *
 * Returns a list of all employee profiles. Admin-only route — returns 403
 * if the caller is not an admin.
 *
 * Query params:
 *   ?search=<string>  — filter by name / employee_id / email (case-insensitive)
 *   ?page=<number>    — 1-based page number (default: 1)
 *   ?limit=<number>   — records per page (default: 50, max: 100)
 *
 * Response: ApiResponse<AdminEmployeeListResponse>
 */
export async function GET(request: NextRequest) {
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

  // ── Role check ────────────────────────────────────────────────────────────
  const role = (user.user_metadata?.role as UserRole | undefined) ?? "employee";
  if (role !== "admin") {
    return NextResponse.json<ApiResponse>(
      {
        success: false,
        error: "Forbidden — admin access required.",
        code: "FORBIDDEN",
      },
      { status: 403 }
    );
  }

  // ── Query params ──────────────────────────────────────────────────────────
  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search")?.trim() ?? "";
  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10));
  const limit = Math.min(
    100,
    Math.max(1, parseInt(searchParams.get("limit") ?? "50", 10))
  );
  const skip = (page - 1) * limit;

  // ── Fetch employees ───────────────────────────────────────────────────────
  const { employees, total } = await getEmployeesList(search, page, limit);

  return NextResponse.json<ApiResponse<AdminEmployeeListResponse>>(
    {
      success: true,
      data: { employees, total },
    },
    { status: 200 }
  );
}
