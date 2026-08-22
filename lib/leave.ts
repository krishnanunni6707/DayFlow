import prisma from "@/lib/prisma";
import { createServiceRoleSupabase } from "@/lib/supabase-server";
import { sendLeaveDecisionEmail } from "@/lib/notify";

export type LeaveTypeInput = "paid" | "sick" | "unpaid";
export type LeaveStatusInput = "pending" | "approved" | "rejected";

export interface CreateLeaveInput {
  userId: string;
  leave_type: LeaveTypeInput;
  date_from: string | Date;
  date_to: string | Date;
  remarks?: string;
}

export async function createLeaveRequest(input: CreateLeaveInput) {
  const { userId, leave_type, date_from, date_to, remarks } = input;
  const dateFromObj = new Date(date_from);
  const dateToObj = new Date(date_to);

  try {
    const leave = await prisma.leaveRequest.create({
      data: {
        user_id: userId,
        leave_type: leave_type as any,
        date_from: dateFromObj,
        date_to: dateToObj,
        remarks: remarks || null,
        status: "pending",
      },
    });
    return leave;
  } catch (err) {
    console.warn("[createLeaveRequest] Prisma failed, using Supabase fallback:", (err as Error).message);
    const supabase = createServiceRoleSupabase();
    const { data, error } = await supabase
      .from("leave_requests")
      .insert({
        user_id: userId,
        leave_type,
        date_from: dateFromObj.toISOString().split("T")[0],
        date_to: dateToObj.toISOString().split("T")[0],
        remarks: remarks || null,
        status: "pending",
      })
      .select()
      .single();

    if (error || !data) {
      throw new Error(error?.message || "Failed to create leave request.");
    }
    return data;
  }
}

export async function getLeaveRequests(scope: "self" | "all" = "self", userId?: string) {
  try {
    const whereClause = scope === "self" && userId ? { user_id: userId } : {};

    const requests = await prisma.leaveRequest.findMany({
      where: whereClause,
      include: {
        profile: {
          select: {
            id: true,
            full_name: true,
            employee_id: true,
            email: true,
            department: true,
          },
        },
      },
      orderBy: { created_at: "desc" },
    });

    return requests;
  } catch (err) {
    console.warn("[getLeaveRequests] Prisma query failed, using Supabase fallback:", (err as Error).message);
    const supabase = createServiceRoleSupabase();
    let query = supabase.from("leave_requests").select("*, profiles:user_id(id, full_name, employee_id, email, department)");

    if (scope === "self" && userId) {
      query = query.eq("user_id", userId);
    }

    const { data, error } = await query.order("created_at", { ascending: false });

    if (error || !data) {
      console.error("[getLeaveRequests] Supabase fallback error:", error);
      return [];
    }

    return data.map((item: any) => ({
      ...item,
      profile: item.profiles,
    }));
  }
}

export async function reviewLeaveRequest(
  leaveId: string,
  reviewerId: string,
  status: "approved" | "rejected",
  adminComment?: string
) {
  // 1. Update Leave Request
  let updatedLeave: any = null;

  try {
    updatedLeave = await prisma.leaveRequest.update({
      where: { id: leaveId },
      data: {
        status: status as any,
        admin_comment: adminComment || null,
        reviewed_by: reviewerId,
        updated_at: new Date(),
      },
      include: {
        profile: {
          select: {
            email: true,
            full_name: true,
          },
        },
      },
    });
  } catch (err) {
    console.warn("[reviewLeaveRequest] Prisma update failed, falling back to Supabase:", (err as Error).message);
    const supabase = createServiceRoleSupabase();

    const { data: updated, error: updateErr } = await supabase
      .from("leave_requests")
      .update({
        status,
        admin_comment: adminComment || null,
        reviewed_by: reviewerId,
        updated_at: new Date().toISOString(),
      })
      .eq("id", leaveId)
      .select("*, profile:profiles!user_id(email, full_name)")
      .single();

    if (updateErr || !updated) {
      throw new Error(updateErr?.message || "Failed to update leave status.");
    }
    updatedLeave = updated;
  }

  // 2. If approved, sync attendance for each day in range to status = 'leave'
  if (status === "approved" && updatedLeave) {
    const startDate = new Date(updatedLeave.date_from);
    const endDate = new Date(updatedLeave.date_to);

    const curr = new Date(startDate);
    while (curr <= endDate) {
      const dateOnly = new Date(Date.UTC(curr.getFullYear(), curr.getMonth(), curr.getDate()));

      try {
        await prisma.attendance.upsert({
          where: {
            user_id_date: {
              user_id: updatedLeave.user_id,
              date: dateOnly,
            },
          },
          create: {
            user_id: updatedLeave.user_id,
            date: dateOnly,
            status: "leave",
          },
          update: {
            status: "leave",
          },
        });
      } catch (attErr) {
        console.warn("[reviewLeaveRequest] Prisma attendance upsert failed, trying Supabase:", (attErr as Error).message);
        const supabase = createServiceRoleSupabase();
        const formattedDate = dateOnly.toISOString().split("T")[0];

        await supabase.from("attendance").upsert(
          {
            user_id: updatedLeave.user_id,
            date: formattedDate,
            status: "leave",
          },
          { onConflict: "user_id,date" }
        );
      }

      curr.setDate(curr.getDate() + 1);
    }
  }

  // 3. Trigger email notification asynchronously (fire-and-forget/non-blocking)
  if (updatedLeave?.profile?.email) {
    sendLeaveDecisionEmail(
      updatedLeave.profile.email,
      status,
      adminComment || undefined
    ).catch((e) => console.error("[sendLeaveDecisionEmail async error]:", e));
  }

  return updatedLeave;
}
