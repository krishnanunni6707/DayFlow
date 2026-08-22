import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";
import { checkOutUser } from "@/lib/attendance";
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

    const record = await checkOutUser(user.id);

    return NextResponse.json<ApiResponse<any>>({
      success: true,
      data: record,
      message: "Checked out successfully",
    });
  } catch (error) {
    console.error("[POST /api/attendance/checkout] Error:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: (error as Error).message || "Failed to check out" },
      { status: 500 }
    );
  }
}
