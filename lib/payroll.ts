import prisma from "@/lib/prisma";
import { createServiceRoleSupabase } from "@/lib/supabase-server";

export interface PayrollRecord {
  id: string;
  user_id: string;
  base_salary: number;
  allowances: number;
  deductions: number;
  net_salary: number;
  effective_date: string;
  updated_by?: string | null;
  created_at?: string;
  updated_at?: string;
  profile?: {
    full_name?: string | null;
    employee_id?: string | null;
    email?: string | null;
    department?: string | null;
    job_title?: string | null;
  } | null;
}

export interface UpdatePayrollInput {
  userId: string; // Employee ID whose payroll is being updated
  adminId: string; // Admin performing the update
  base_salary: number;
  allowances: number;
  deductions: number;
  effective_date?: string | Date;
}

export async function getPayrollByUserId(userId: string): Promise<PayrollRecord | null> {
  try {
    const record = await prisma.payroll.findFirst({
      where: { user_id: userId },
      orderBy: { created_at: "desc" },
      include: {
        profile: {
          select: {
            full_name: true,
            employee_id: true,
            email: true,
            department: true,
            job_title: true,
          },
        },
      },
    });

    if (!record) return null;

    const base = Number(record.base_salary || 0);
    const allow = Number(record.allowances || 0);
    const ded = Number(record.deductions || 0);

    return {
      id: record.id,
      user_id: record.user_id,
      base_salary: base,
      allowances: allow,
      deductions: ded,
      net_salary: base + allow - ded,
      effective_date: typeof record.effective_date === "string"
        ? record.effective_date
        : new Date(record.effective_date).toISOString().split("T")[0],
      updated_by: record.updated_by,
      created_at: record.created_at ? new Date(record.created_at).toISOString() : undefined,
      updated_at: record.updated_at ? new Date(record.updated_at).toISOString() : undefined,
      profile: record.profile,
    };
  } catch (err) {
    console.warn("[getPayrollByUserId] Prisma query failed, using Supabase fallback:", (err as Error).message);
    const supabase = createServiceRoleSupabase();
    const { data, error } = await supabase
      .from("payroll")
      .select("*, profile:profiles!user_id(full_name, employee_id, email, department, job_title)")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data) return null;

    const base = Number(data.base_salary || 0);
    const allow = Number(data.allowances || 0);
    const ded = Number(data.deductions || 0);

    return {
      id: data.id,
      user_id: data.user_id,
      base_salary: base,
      allowances: allow,
      deductions: ded,
      net_salary: base + allow - ded,
      effective_date: data.effective_date,
      updated_by: data.updated_by,
      created_at: data.created_at,
      updated_at: data.updated_at,
      profile: data.profile,
    };
  }
}

export async function getAllPayrolls(): Promise<PayrollRecord[]> {
  try {
    // Get all profiles first to make sure every employee has a payroll view
    const profiles = await prisma.profile.findMany({
      select: {
        id: true,
        full_name: true,
        employee_id: true,
        email: true,
        department: true,
        job_title: true,
        payroll: {
          orderBy: { created_at: "desc" },
          take: 1,
        },
      },
      orderBy: { created_at: "desc" },
    });

    return profiles.map((p) => {
      const pRecord = p.payroll[0];
      const base = Number(pRecord?.base_salary || 0);
      const allow = Number(pRecord?.allowances || 0);
      const ded = Number(pRecord?.deductions || 0);

      return {
        id: pRecord?.id || `draft-${p.id}`,
        user_id: p.id,
        base_salary: base,
        allowances: allow,
        deductions: ded,
        net_salary: base + allow - ded,
        effective_date: pRecord?.effective_date
          ? new Date(pRecord.effective_date).toISOString().split("T")[0]
          : new Date().toISOString().split("T")[0],
        updated_by: pRecord?.updated_by,
        created_at: pRecord?.created_at ? new Date(pRecord.created_at).toISOString() : undefined,
        updated_at: pRecord?.updated_at ? new Date(pRecord.updated_at).toISOString() : undefined,
        profile: {
          full_name: p.full_name,
          employee_id: p.employee_id,
          email: p.email,
          department: p.department,
          job_title: p.job_title,
        },
      };
    });
  } catch (err) {
    console.warn("[getAllPayrolls] Prisma query failed, using Supabase fallback:", (err as Error).message);
    const supabase = createServiceRoleSupabase();
    const { data: profiles, error } = await supabase
      .from("profiles")
      .select("*, payroll:payroll!user_id(*)")
      .order("created_at", { ascending: false });

    if (error || !profiles) return [];

    return profiles.map((p: any) => {
      const pRecord = Array.isArray(p.payroll) ? p.payroll[0] : p.payroll;
      const base = Number(pRecord?.base_salary || 0);
      const allow = Number(pRecord?.allowances || 0);
      const ded = Number(pRecord?.deductions || 0);

      return {
        id: pRecord?.id || `draft-${p.id}`,
        user_id: p.id,
        base_salary: base,
        allowances: allow,
        deductions: ded,
        net_salary: base + allow - ded,
        effective_date: pRecord?.effective_date || new Date().toISOString().split("T")[0],
        updated_by: pRecord?.updated_by,
        created_at: pRecord?.created_at,
        updated_at: pRecord?.updated_at,
        profile: {
          full_name: p.full_name,
          employee_id: p.employee_id,
          email: p.email,
          department: p.department,
          job_title: p.job_title,
        },
      };
    });
  }
}

export async function upsertPayroll(input: UpdatePayrollInput): Promise<PayrollRecord> {
  const { userId, adminId, base_salary, allowances, deductions, effective_date } = input;
  const effectiveDateObj = effective_date ? new Date(effective_date) : new Date();

  // Find existing payroll record for user
  let existingId: string | null = null;
  try {
    const existing = await prisma.payroll.findFirst({
      where: { user_id: userId },
      select: { id: true },
    });
    if (existing) existingId = existing.id;
  } catch {
    // fallback check via Supabase below if needed
  }

  try {
    let result: any;
    if (existingId) {
      result = await prisma.payroll.update({
        where: { id: existingId },
        data: {
          base_salary,
          allowances,
          deductions,
          effective_date: effectiveDateObj,
          updated_by: adminId,
          updated_at: new Date(),
        },
      });
    } else {
      result = await prisma.payroll.create({
        data: {
          user_id: userId,
          base_salary,
          allowances,
          deductions,
          effective_date: effectiveDateObj,
          updated_by: adminId,
        },
      });
    }

    const base = Number(result.base_salary);
    const allow = Number(result.allowances);
    const ded = Number(result.deductions);

    return {
      id: result.id,
      user_id: result.user_id,
      base_salary: base,
      allowances: allow,
      deductions: ded,
      net_salary: base + allow - ded,
      effective_date: new Date(result.effective_date).toISOString().split("T")[0],
      updated_by: result.updated_by,
    };
  } catch (err) {
    console.warn("[upsertPayroll] Prisma write failed, falling back to Supabase:", (err as Error).message);
    const supabase = createServiceRoleSupabase();
    const payload = {
      user_id: userId,
      base_salary,
      allowances,
      deductions,
      effective_date: effectiveDateObj.toISOString().split("T")[0],
      updated_by: adminId,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from("payroll")
      .upsert(payload, { onConflict: "id" })
      .select()
      .single();

    if (error || !data) {
      throw new Error(error?.message || "Failed to update payroll.");
    }

    const base = Number(data.base_salary);
    const allow = Number(data.allowances);
    const ded = Number(data.deductions);

    return {
      id: data.id,
      user_id: data.user_id,
      base_salary: base,
      allowances: allow,
      deductions: ded,
      net_salary: base + allow - ded,
      effective_date: data.effective_date,
      updated_by: data.updated_by,
    };
  }
}
