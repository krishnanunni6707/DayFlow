import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase, createServiceRoleSupabase } from "@/lib/supabase-server";
import { getEmployeesList, getProfileById } from "@/lib/profiles";
import prisma from "@/lib/prisma";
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

/**
 * POST /api/admin/employees
 *
 * Creates a new employee account (Auth user + Profile + optional initial Payroll).
 * Admin-only route.
 */
export async function POST(request: NextRequest) {
  const supabase = await createServerSupabase();
  const {
    data: { user: currentUser },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !currentUser) {
    return NextResponse.json<ApiResponse>(
      { success: false, error: "Unauthorized.", code: "UNAUTHORIZED" },
      { status: 401 }
    );
  }

  const currentRole = (currentUser.user_metadata?.role as UserRole | undefined) ?? "employee";
  if (currentRole !== "admin") {
    return NextResponse.json<ApiResponse>(
      { success: false, error: "Forbidden — admin access required.", code: "FORBIDDEN" },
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

  const {
    employee_id,
    full_name,
    email,
    password = "Password123!",
    role = "employee",
    department,
    job_title,
    phone,
    address,
    date_joined,
    base_salary,
  } = body;

  if (!employee_id?.trim() || !full_name?.trim() || !email?.trim()) {
    return NextResponse.json<ApiResponse>(
      { success: false, error: "Employee ID, Full Name, and Email are required." },
      { status: 400 }
    );
  }

  try {
    const serviceSupabase = createServiceRoleSupabase();

    // 1. Create Auth user via Supabase admin
    const { data: createdAuth, error: createAuthError } = await serviceSupabase.auth.admin.createUser({
      email: email.trim(),
      password: password || "Password123!",
      email_confirm: true,
      user_metadata: {
        employee_id: employee_id.trim(),
        full_name: full_name.trim(),
        role: role === "admin" ? "admin" : "employee",
      },
    });

    if (createAuthError || !createdAuth?.user) {
      console.error("[POST /api/admin/employees] Error creating auth user:", createAuthError);
      return NextResponse.json<ApiResponse>(
        {
          success: false,
          error: createAuthError?.message || "Failed to create user account.",
        },
        { status: 400 }
      );
    }

    const newUserId = createdAuth.user.id;

    // 2. Ensure profile exists and update additional fields
    // Wait briefly or upsert profile in case Postgres trigger latency
    const dateJoinedParsed = date_joined ? new Date(date_joined) : new Date();

    const profileData = {
      id: newUserId,
      employee_id: employee_id.trim(),
      email: email.trim(),
      full_name: full_name.trim(),
      role: (role === "admin" ? "admin" : "employee") as any,
      department: department?.trim() || null,
      job_title: job_title?.trim() || null,
      phone: phone?.trim() || null,
      address: address?.trim() || null,
      date_joined: dateJoinedParsed,
      updated_at: new Date(),
    };

    let profileResult: UserProfile | null = null;

    try {
      const upserted = await prisma.profile.upsert({
        where: { id: newUserId },
        update: profileData,
        create: {
          ...profileData,
          created_at: new Date(),
        },
      });

      profileResult = {
        id: upserted.id,
        employee_id: upserted.employee_id,
        email: upserted.email,
        full_name: upserted.full_name,
        role: upserted.role as UserRole,
        phone: upserted.phone,
        address: upserted.address,
        job_title: upserted.job_title,
        department: upserted.department,
        date_joined: upserted.date_joined ? new Date(upserted.date_joined).toISOString() : null,
        profile_picture_url: upserted.profile_picture_url,
        created_at: upserted.created_at ? new Date(upserted.created_at).toISOString() : null,
        updated_at: upserted.updated_at ? new Date(upserted.updated_at).toISOString() : null,
      };
    } catch (prismaErr) {
      console.warn("[POST /api/admin/employees] Prisma upsert fallback to Supabase:", prismaErr);
      const { data: spProfile } = await serviceSupabase
        .from("profiles")
        .upsert(profileData)
        .select()
        .single();
      if (spProfile) {
        profileResult = spProfile as UserProfile;
      }
    }

    // 3. Optional initial payroll record
    if (base_salary && Number(base_salary) > 0) {
      try {
        await prisma.payroll.create({
          data: {
            user_id: newUserId,
            base_salary: Number(base_salary),
            allowances: 0,
            deductions: 0,
            effective_date: dateJoinedParsed,
            updated_by: currentUser.id,
          },
        });
      } catch (payrollErr) {
        console.warn("[POST /api/admin/employees] Initial payroll record notice:", payrollErr);
      }
    }

    return NextResponse.json<ApiResponse<{ user: UserProfile }>>(
      {
        success: true,
        data: { user: profileResult || (profileData as any) },
        message: "Employee successfully added to the directory.",
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("[POST /api/admin/employees] Unexpected error:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: error.message || "Failed to create employee." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/employees
 *
 * Deletes an employee user account and cascades profile/related records.
 * Admin-only route.
 */
export async function DELETE(request: NextRequest) {
  const supabase = await createServerSupabase();
  const {
    data: { user: currentUser },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !currentUser) {
    return NextResponse.json<ApiResponse>(
      { success: false, error: "Unauthorized.", code: "UNAUTHORIZED" },
      { status: 401 }
    );
  }

  const currentRole = (currentUser.user_metadata?.role as UserRole | undefined) ?? "employee";
  if (currentRole !== "admin") {
    return NextResponse.json<ApiResponse>(
      { success: false, error: "Forbidden — admin access required.", code: "FORBIDDEN" },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(request.url);
  const targetId = searchParams.get("id");

  if (!targetId) {
    return NextResponse.json<ApiResponse>(
      { success: false, error: "Employee ID is required." },
      { status: 400 }
    );
  }

  if (targetId === currentUser.id) {
    return NextResponse.json<ApiResponse>(
      { success: false, error: "You cannot delete your own admin account." },
      { status: 400 }
    );
  }

  try {
    const serviceSupabase = createServiceRoleSupabase();

    // 1. Delete from Supabase Auth (cascades to profiles and foreign keys)
    const { error: deleteAuthError } = await serviceSupabase.auth.admin.deleteUser(targetId);

    if (deleteAuthError) {
      console.warn("[DELETE /api/admin/employees] Supabase auth delete warning:", deleteAuthError.message);
      // Fallback: try Prisma delete
      try {
        await prisma.profile.delete({ where: { id: targetId } });
      } catch (pErr) {
        console.error("[DELETE /api/admin/employees] Prisma fallback delete failed:", pErr);
      }
    }

    return NextResponse.json<ApiResponse<{ id: string }>>(
      {
        success: true,
        data: { id: targetId },
        message: "Employee removed successfully.",
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("[DELETE /api/admin/employees] Error deleting employee:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: error.message || "Failed to delete employee." },
      { status: 500 }
    );
  }
}
