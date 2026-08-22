import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";
import { checkInUser } from "@/lib/attendance";
import type { ApiResponse } from "@/lib/types";

export async function POST() {
  try {
    const supabase = await createServerSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const record = await checkInUser(user.id);

    return NextResponse.json<ApiResponse<any>>({
      success: true,
      data: record,
      message: "Checked in successfully",
    });
  } catch (error) {
    console.error("[POST /api/attendance/checkin] Error:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: (error as Error).message || "Failed to check in" },
      { status: 500 }
    );
  }
}
