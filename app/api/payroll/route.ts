import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";
import { getProfileById } from "@/lib/profiles";
import { getAllPayrolls } from "@/lib/payroll";
import type { ApiResponse } from "@/lib/types";

/**
 * GET /api/payroll
 * Returns list of payroll records for all employees (Admin-only).
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const userId = user?.id || request.headers.get("x-user-id");

    if (!userId) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "Unauthorized. Please log in." },
        { status: 401 }
      );
    }

    const profile = await getProfileById(userId);
    if (profile?.role !== "admin") {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "Forbidden. Admin access required." },
        { status: 403 }
      );
    }

    const records = await getAllPayrolls();

    return NextResponse.json<ApiResponse<typeof records>>({
      success: true,
      data: records,
    });
  } catch (err) {
    console.error("[GET /api/payroll] Error:", err);
    return NextResponse.json<ApiResponse>(
      { success: false, error: (err as Error).message || "Internal server error." },
      { status: 500 }
    );
  }
}
