import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";
import { getProfileById } from "@/lib/profiles";
import { reviewLeaveRequest } from "@/lib/leave";
import type { ApiResponse } from "@/lib/types";

/**
 * PATCH /api/leave/[id]/decision
 * Body: { status: 'approved' | 'rejected', admin_comment?: string }
 */
export async function PATCH(
  request: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const params = await props.params;
    const leaveId = params.id;

    if (!leaveId) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "Leave ID is required." },
        { status: 400 }
      );
    }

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

    let body: any;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "Invalid JSON body." },
        { status: 400 }
      );
    }

    const { status, admin_comment } = body;

    if (!status || !["approved", "rejected"].includes(status)) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "Status must be 'approved' or 'rejected'." },
        { status: 400 }
      );
    }

    const updatedLeave = await reviewLeaveRequest(
      leaveId,
      userId,
      status as "approved" | "rejected",
      admin_comment
    );

    return NextResponse.json<ApiResponse<typeof updatedLeave>>({
      success: true,
      data: updatedLeave,
      message: `Leave request ${status} successfully.`,
    });
  } catch (err) {
    console.error("[PATCH /api/leave/[id]/decision] Error:", err);
    return NextResponse.json<ApiResponse>(
      { success: false, error: (err as Error).message || "Internal server error." },
      { status: 500 }
    );
  }
}
