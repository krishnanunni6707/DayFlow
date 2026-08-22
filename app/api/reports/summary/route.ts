import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";
import { getProfileById } from "@/lib/profiles";
import prisma from "@/lib/prisma";
import { createServiceRoleSupabase } from "@/lib/supabase-server";
import type { ApiResponse } from "@/lib/types";

/**
 * GET /api/reports/summary
 * Admin-only endpoint returning aggregated attendance, payroll, and leave stats.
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

    // 1. Attendance aggregation
    let attendanceStats = { present: 0, absent: 0, half_day: 0, leave: 0, total: 0 };
    let attendanceByStatus: Array<{ status: string; count: number }> = [];

    try {
      const attendanceGroups = await prisma.attendance.groupBy({
        by: ["status"],
        _count: { status: true },
      });

      attendanceGroups.forEach((g) => {
        const count = g._count.status;
        if (g.status === "present") attendanceStats.present += count;
        if (g.status === "absent") attendanceStats.absent += count;
        if (g.status === "half_day") attendanceStats.half_day += count;
        if (g.status === "leave") attendanceStats.leave += count;
        attendanceStats.total += count;
      });

      attendanceByStatus = [
        { status: "Present", count: attendanceStats.present },
        { status: "Absent", count: attendanceStats.absent },
        { status: "Half Day", count: attendanceStats.half_day },
        { status: "On Leave", count: attendanceStats.leave },
      ];
    } catch {
      const db = createServiceRoleSupabase();
      const { data } = await db.from("attendance").select("status");
      if (data) {
        data.forEach((r: any) => {
          if (r.status === "present") attendanceStats.present++;
          if (r.status === "absent") attendanceStats.absent++;
          if (r.status === "half_day") attendanceStats.half_day++;
          if (r.status === "leave") attendanceStats.leave++;
          attendanceStats.total++;
        });
        attendanceByStatus = [
          { status: "Present", count: attendanceStats.present },
          { status: "Absent", count: attendanceStats.absent },
          { status: "Half Day", count: attendanceStats.half_day },
          { status: "On Leave", count: attendanceStats.leave },
        ];
      }
    }

    // 2. Payroll aggregation
    let payrollStats = {
      totalEmployees: 0,
      totalBaseSalary: 0,
      totalAllowances: 0,
      totalDeductions: 0,
      totalNetSalary: 0,
    };
    let departmentPayroll: Array<{ department: string; totalSalary: number; employeeCount: number }> = [];

    try {
      const profiles = await prisma.profile.findMany({
        select: {
          department: true,
          payroll: {
            take: 1,
            orderBy: { created_at: "desc" },
          },
        },
      });

      payrollStats.totalEmployees = profiles.length;
      const deptMap: Record<string, { totalSalary: number; employeeCount: number }> = {};

      profiles.forEach((p) => {
        const dept = p.department || "General";
        const pay = p.payroll[0];
        const base = Number(pay?.base_salary || 0);
        const allow = Number(pay?.allowances || 0);
        const ded = Number(pay?.deductions || 0);
        const net = base + allow - ded;

        payrollStats.totalBaseSalary += base;
        payrollStats.totalAllowances += allow;
        payrollStats.totalDeductions += ded;
        payrollStats.totalNetSalary += net;

        if (!deptMap[dept]) {
          deptMap[dept] = { totalSalary: 0, employeeCount: 0 };
        }
        deptMap[dept].totalSalary += net;
        deptMap[dept].employeeCount += 1;
      });

      departmentPayroll = Object.entries(deptMap).map(([department, data]) => ({
        department,
        totalSalary: data.totalSalary,
        employeeCount: data.employeeCount,
      }));
    } catch {
      const db = createServiceRoleSupabase();
      const { data: profiles } = await db.from("profiles").select("department, payroll:payroll!user_id(*)");
      if (profiles) {
        payrollStats.totalEmployees = profiles.length;
        const deptMap: Record<string, { totalSalary: number; employeeCount: number }> = {};

        profiles.forEach((p: any) => {
          const dept = p.department || "General";
          const pay = Array.isArray(p.payroll) ? p.payroll[0] : p.payroll;
          const base = Number(pay?.base_salary || 0);
          const allow = Number(pay?.allowances || 0);
          const ded = Number(pay?.deductions || 0);
          const net = base + allow - ded;

          payrollStats.totalBaseSalary += base;
          payrollStats.totalAllowances += allow;
          payrollStats.totalDeductions += ded;
          payrollStats.totalNetSalary += net;

          if (!deptMap[dept]) {
            deptMap[dept] = { totalSalary: 0, employeeCount: 0 };
          }
          deptMap[dept].totalSalary += net;
          deptMap[dept].employeeCount += 1;
        });

        departmentPayroll = Object.entries(deptMap).map(([department, data]) => ({
          department,
          totalSalary: data.totalSalary,
          employeeCount: data.employeeCount,
        }));
      }
    }

    // 3. Leave Request aggregation
    let leaveStats = { pending: 0, approved: 0, rejected: 0, total: 0 };
    try {
      const leaveGroups = await prisma.leaveRequest.groupBy({
        by: ["status"],
        _count: { status: true },
      });

      leaveGroups.forEach((g) => {
        const count = g._count.status;
        if (g.status === "pending") leaveStats.pending += count;
        if (g.status === "approved") leaveStats.approved += count;
        if (g.status === "rejected") leaveStats.rejected += count;
        leaveStats.total += count;
      });
    } catch {
      const db = createServiceRoleSupabase();
      const { data } = await db.from("leave_requests").select("status");
      if (data) {
        data.forEach((r: any) => {
          if (r.status === "pending") leaveStats.pending++;
          if (r.status === "approved") leaveStats.approved++;
          if (r.status === "rejected") leaveStats.rejected++;
          leaveStats.total++;
        });
      }
    }

    return NextResponse.json<ApiResponse<{
      attendanceStats: typeof attendanceStats;
      attendanceByStatus: typeof attendanceByStatus;
      payrollStats: typeof payrollStats;
      departmentPayroll: typeof departmentPayroll;
      leaveStats: typeof leaveStats;
    }>>({
      success: true,
      data: {
        attendanceStats,
        attendanceByStatus,
        payrollStats,
        departmentPayroll,
        leaveStats,
      },
    });
  } catch (err) {
    console.error("[GET /api/reports/summary] Error:", err);
    return NextResponse.json<ApiResponse>(
      { success: false, error: (err as Error).message || "Internal server error." },
      { status: 500 }
    );
  }
}
