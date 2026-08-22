import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";
import { getProfileById } from "@/lib/profiles";
import { createLeaveRequest, getLeaveRequests, LeaveTypeInput } from "@/lib/leave";
import type { ApiResponse } from "@/lib/types";

/**
 * GET /api/leave?scope=self|all
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    // Support dev/header override if provided
    const userId = user?.id || request.headers.get("x-user-id");

    if (!userId) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "Unauthorized. Please log in." },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const scope = searchParams.get("scope") === "all" ? "all" : "self";

    if (scope === "all") {
      const profile = await getProfileById(userId);
      if (profile?.role !== "admin") {
        return NextResponse.json<ApiResponse>(
          { success: false, error: "Forbidden. Admin access required." },
          { status: 403 }
        );
      }
    }

    const requests = await getLeaveRequests(scope, userId);

    return NextResponse.json<ApiResponse<typeof requests>>({
      success: true,
      data: requests,
    });
  } catch (err) {
    console.error("[GET /api/leave] Error:", err);
    return NextResponse.json<ApiResponse>(
      { success: false, error: (err as Error).message || "Internal server error." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/leave
 * Body: { leave_type: 'paid' | 'sick' | 'unpaid', date_from: string, date_to: string, remarks?: string }
 */
export async function POST(request: NextRequest) {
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

    let body: any;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "Invalid JSON body." },
        { status: 400 }
      );
    }

    const { leave_type, date_from, date_to, remarks } = body;

    if (!leave_type || !date_from || !date_to) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "leave_type, date_from, and date_to are required." },
        { status: 400 }
      );
    }

    if (!["paid", "sick", "unpaid"].includes(leave_type)) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "Invalid leave_type. Must be paid, sick, or unpaid." },
        { status: 400 }
      );
    }

    const newRequest = await createLeaveRequest({
      userId,
      leave_type: leave_type as LeaveTypeInput,
      date_from,
      date_to,
      remarks,
    });

    return NextResponse.json<ApiResponse<typeof newRequest>>(
      {
        success: true,
        data: newRequest,
        message: "Leave request submitted successfully.",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/leave] Error:", err);
    return NextResponse.json<ApiResponse>(
      { success: false, error: (err as Error).message || "Internal server error." },
      { status: 500 }
    );
  }
}
