import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";
import { getProfileById } from "@/lib/profiles";
import { getPayrollByUserId, upsertPayroll } from "@/lib/payroll";
import type { ApiResponse } from "@/lib/types";

/**
 * GET /api/payroll/[id]
 * Target user or Admin access. Returns salary details.
 */
export async function GET(
  request: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const params = await props.params;
    const targetUserId = params.id;

    if (!targetUserId) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "Target user ID is required." },
        { status: 400 }
      );
    }

    const supabase = await createServerSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const currentUserId = user?.id || request.headers.get("x-user-id");

    if (!currentUserId) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "Unauthorized. Please log in." },
        { status: 401 }
      );
    }

    const currentProfile = await getProfileById(currentUserId);
    const isAdmin = currentProfile?.role === "admin";
    const isSelf = currentUserId === targetUserId;

    if (!isAdmin && !isSelf) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "Forbidden. You can only view your own payroll." },
        { status: 403 }
      );
    }

    const payroll = await getPayrollByUserId(targetUserId);

    return NextResponse.json<ApiResponse<typeof payroll>>({
      success: true,
      data: payroll,
    });
  } catch (err) {
    console.error("[GET /api/payroll/[id]] Error:", err);
    return NextResponse.json<ApiResponse>(
      { success: false, error: (err as Error).message || "Internal server error." },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/payroll/[id]
 * Admin only. Updates salary structure.
 * Body: { base_salary: number, allowances: number, deductions: number, effective_date?: string }
 */
export async function PATCH(
  request: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const params = await props.params;
    const targetUserId = params.id;

    if (!targetUserId) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "Target user ID is required." },
        { status: 400 }
      );
    }

    const supabase = await createServerSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const currentUserId = user?.id || request.headers.get("x-user-id");

    if (!currentUserId) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "Unauthorized. Please log in." },
        { status: 401 }
      );
    }

    const currentProfile = await getProfileById(currentUserId);
    if (currentProfile?.role !== "admin") {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "Forbidden. Admin access required to update payroll." },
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

    const base_salary = Number(body.base_salary);
    const allowances = Number(body.allowances ?? 0);
    const deductions = Number(body.deductions ?? 0);
    const effective_date = body.effective_date;

    // Validation: no negative numbers, base_salary required and >= 0
    if (isNaN(base_salary) || base_salary < 0) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "Base salary must be a non-negative number." },
        { status: 400 }
      );
    }

    if (isNaN(allowances) || allowances < 0) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "Allowances must be a non-negative number." },
        { status: 400 }
      );
    }

    if (isNaN(deductions) || deductions < 0) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "Deductions must be a non-negative number." },
        { status: 400 }
      );
    }

    const updatedRecord = await upsertPayroll({
      userId: targetUserId,
      adminId: currentUserId,
      base_salary,
      allowances,
      deductions,
      effective_date,
    });

    return NextResponse.json<ApiResponse<typeof updatedRecord>>({
      success: true,
      data: updatedRecord,
      message: "Payroll structure updated successfully.",
    });
  } catch (err) {
    console.error("[PATCH /api/payroll/[id]] Error:", err);
    return NextResponse.json<ApiResponse>(
      { success: false, error: (err as Error).message || "Internal server error." },
      { status: 500 }
    );
  }
}
