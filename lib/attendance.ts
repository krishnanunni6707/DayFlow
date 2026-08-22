import prisma from "@/lib/prisma";
import { createServiceRoleSupabase } from "@/lib/supabase-server";
import type { AttendanceStatus } from "@/lib/types";

// ---------------------------------------------------------------------------
// Attendance Database & Helper Service
// ---------------------------------------------------------------------------

/**
 * Normalizes a date string or Date object to a YYYY-MM-DD Date at 00:00:00 UTC.
 */
export function normalizeDate(dateInput: Date | string): Date {
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return new Date(`${year}-${month}-${day}T00:00:00.000Z`);
}

/**
 * Primary shared helper required by Member 2 (Attendance) and Member 3 (Leave Approval).
 * Upserts today's/target date's attendance row for the user with the specified status.
 *
 * @param userId - UUID of the employee profile/user
 * @param date - Date object or ISO date string (YYYY-MM-DD)
 * @param status - "present" | "absent" | "half_day" | "leave"
 */
export async function setAttendanceStatus(
  userId: string,
  date: Date | string,
  status: AttendanceStatus
) {
  const targetDate = normalizeDate(date);

  // 1. Try Prisma upsert
  try {
    const updated = await prisma.attendance.upsert({
      where: {
        user_id_date: {
          user_id: userId,
          date: targetDate,
        },
      },
      update: {
        status: status as any,
      },
      create: {
        user_id: userId,
        date: targetDate,
        status: status as any,
      },
    });

    return updated;
  } catch (err) {
    console.warn(
      "[setAttendanceStatus] Prisma upsert failed, attempting Supabase fallback:",
      (err as Error).message
    );
  }

  // 2. Fallback to Supabase client
  try {
    const supabase = createServiceRoleSupabase();
    const dateStr = targetDate.toISOString().split("T")[0];

    // Check existing
    const { data: existing } = await supabase
      .from("attendance")
      .select("id")
      .eq("user_id", userId)
      .eq("date", dateStr)
      .single();

    if (existing) {
      const { data, error } = await supabase
        .from("attendance")
        .update({ status })
        .eq("id", existing.id)
        .select()
        .single();

      if (error) throw error;
      return data;
    } else {
      const { data, error } = await supabase
        .from("attendance")
        .insert({
          user_id: userId,
          date: dateStr,
          status,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    }
  } catch (err) {
    console.error("[setAttendanceStatus] Supabase fallback failed:", err);
    throw new Error(`Failed to set attendance status: ${(err as Error).message}`);
  }
}

/**
 * Record check-in timestamp for today.
 */
export async function checkInUser(userId: string) {
  const now = new Date();
  const today = normalizeDate(now);

  try {
    const record = await prisma.attendance.upsert({
      where: {
        user_id_date: {
          user_id: userId,
          date: today,
        },
      },
      update: {
        check_in: now,
        status: "present" as any,
      },
      create: {
        user_id: userId,
        date: today,
        check_in: now,
        status: "present" as any,
      },
    });
    return record;
  } catch (err) {
    console.warn("[checkInUser] Prisma failed, using Supabase fallback:", (err as Error).message);
    const supabase = createServiceRoleSupabase();
    const dateStr = today.toISOString().split("T")[0];

    const { data: existing } = await supabase
      .from("attendance")
      .select("id")
      .eq("user_id", userId)
      .eq("date", dateStr)
      .single();

    if (existing) {
      const { data } = await supabase
        .from("attendance")
        .update({ check_in: now.toISOString(), status: "present" })
        .eq("id", existing.id)
        .select()
        .single();
      return data;
    } else {
      const { data } = await supabase
        .from("attendance")
        .insert({
          user_id: userId,
          date: dateStr,
          check_in: now.toISOString(),
          status: "present",
        })
        .select()
        .single();
      return data;
    }
  }
}

/**
 * Record check-out timestamp for today.
 */
export async function checkOutUser(userId: string) {
  const now = new Date();
  const today = normalizeDate(now);

  try {
    const record = await prisma.attendance.update({
      where: {
        user_id_date: {
          user_id: userId,
          date: today,
        },
      },
      data: {
        check_out: now,
      },
    });
    return record;
  } catch (err) {
    console.warn("[checkOutUser] Prisma failed, using Supabase fallback:", (err as Error).message);
    const supabase = createServiceRoleSupabase();
    const dateStr = today.toISOString().split("T")[0];

    const { data } = await supabase
      .from("attendance")
      .update({ check_out: now.toISOString() })
      .eq("user_id", userId)
      .eq("date", dateStr)
      .select()
      .single();

    return data;
  }
}

/**
 * Fetch attendance logs for a user over a date range.
 */
export async function getAttendanceByRange(
  userId: string,
  startDate?: string | Date,
  endDate?: string | Date
) {
  const start = startDate ? normalizeDate(startDate) : new Date(Date.now() - 30 * 86400_000);
  const end = endDate ? normalizeDate(endDate) : new Date();

  try {
    const list = await prisma.attendance.findMany({
      where: {
        user_id: userId,
        date: {
          gte: start,
          lte: end,
        },
      },
      orderBy: { date: "desc" },
    });
    return list;
  } catch (err) {
    console.warn("[getAttendanceByRange] Prisma failed, using Supabase fallback:", (err as Error).message);
    const supabase = createServiceRoleSupabase();
    const { data } = await supabase
      .from("attendance")
      .select("*")
      .eq("user_id", userId)
      .gte("date", start.toISOString().split("T")[0])
      .lte("date", end.toISOString().split("T")[0])
      .order("date", { ascending: false });

    return data || [];
  }
}

/**
 * Fetch today's attendance record for a user.
 */
export async function getTodayAttendance(userId: string) {
  const today = normalizeDate(new Date());

  try {
    const record = await prisma.attendance.findUnique({
      where: {
        user_id_date: {
          user_id: userId,
          date: today,
        },
      },
    });
    return record;
  } catch (err) {
    console.warn("[getTodayAttendance] Prisma failed, using Supabase fallback:", (err as Error).message);
    const supabase = createServiceRoleSupabase();
    const { data } = await supabase
      .from("attendance")
      .select("*")
      .eq("user_id", userId)
      .eq("date", today.toISOString().split("T")[0])
      .maybeSingle();

    return data;
  }
}
