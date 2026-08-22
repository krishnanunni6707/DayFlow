import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";
import { getProfileById } from "@/lib/profiles";
import {
  getAttendanceByRange,
  getTodayAttendance,
  setAttendanceStatus,
} from "@/lib/attendance";
import type { ApiResponse, AttendanceStatus } from "@/lib/types";

export async function GET(req: NextRequest) {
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

    const { searchParams } = new URL(req.url);
    const requestedEmployeeId = searchParams.get("employeeId") || user.id;
    const range = searchParams.get("range") || "month"; // 'today' | 'week' | 'month'

    // Server-side role check if requesting another user's attendance
    if (requestedEmployeeId !== user.id) {
      const viewerProfile = await getProfileById(user.id);
      if (viewerProfile?.role !== "admin") {
        return NextResponse.json<ApiResponse>(
          { success: false, error: "Forbidden: Admin access required" },
          { status: 403 }
        );
      }
    }

    if (range === "today") {
      const todayRecord = await getTodayAttendance(requestedEmployeeId);
      return NextResponse.json<ApiResponse<any>>({
        success: true,
        data: todayRecord,
      });
    }

    const now = new Date();
    let startDate: Date;

    if (range === "week") {
      startDate = new Date(now.getTime() - 7 * 86400_000);
    } else if (range === "month") {
      startDate = new Date(now.getTime() - 30 * 86400_000);
    } else {
      const customStart = searchParams.get("startDate");
      startDate = customStart ? new Date(customStart) : new Date(now.getTime() - 30 * 86400_000);
    }

    const records = await getAttendanceByRange(requestedEmployeeId, startDate, now);

    return NextResponse.json<ApiResponse<any>>({
      success: true,
      data: records,
    });
  } catch (error) {
    console.error("[GET /api/attendance] Error:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: (error as Error).message || "Failed to fetch attendance" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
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

    const body = await req.json();
    const { userId, date, status } = body as {
      userId?: string;
      date?: string;
      status?: AttendanceStatus;
    };

    const targetUserId = userId || user.id;

    // Server-side role check if modifying another user's status
    if (targetUserId !== user.id) {
      const viewerProfile = await getProfileById(user.id);
      if (viewerProfile?.role !== "admin") {
        return NextResponse.json<ApiResponse>(
          { success: false, error: "Forbidden: Admin access required" },
          { status: 403 }
        );
      }
    }

    if (!date || !status) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "Missing required fields: date and status" },
        { status: 400 }
      );
    }

    const updated = await setAttendanceStatus(targetUserId, date, status);

    return NextResponse.json<ApiResponse<any>>({
      success: true,
      data: updated,
      message: "Attendance status updated successfully",
    });
  } catch (error) {
    console.error("[POST /api/attendance] Error:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: (error as Error).message || "Failed to update attendance" },
      { status: 500 }
    );
  }
}
