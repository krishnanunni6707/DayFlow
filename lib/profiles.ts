import prisma from "@/lib/prisma";
import { createServerSupabase, createServiceRoleSupabase } from "@/lib/supabase-server";
import type { UserProfile, UserRole } from "@/lib/types";

/**
 * Fetch a single profile by user ID.
 * Tries Prisma first, and gracefully falls back to Supabase client if Prisma pooler is busy/blocked.
 */
export async function getProfileById(userId: string): Promise<UserProfile | null> {
  // 1. Try Prisma
  try {
    const profile = await prisma.profile.findUnique({
      where: { id: userId },
    });
    if (profile) {
      return {
        id: profile.id,
        employee_id: profile.employee_id,
        email: profile.email,
        full_name: profile.full_name,
        role: profile.role as UserRole,
        phone: profile.phone,
        address: profile.address,
        job_title: profile.job_title,
        department: profile.department,
        date_joined: profile.date_joined ? new Date(profile.date_joined).toISOString() : null,
        profile_picture_url: profile.profile_picture_url,
        created_at: profile.created_at ? new Date(profile.created_at).toISOString() : null,
        updated_at: profile.updated_at ? new Date(profile.updated_at).toISOString() : null,
      };
    }
  } catch (err) {
    console.warn("[getProfileById] Prisma query failed, falling back to Supabase:", (err as Error).message);
  }

  // 2. Fallback to Supabase
  try {
    const supabase = createServiceRoleSupabase();
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single();

    if (error || !data) {
      return null;
    }

    return {
      id: data.id,
      employee_id: data.employee_id,
      email: data.email,
      full_name: data.full_name,
      role: data.role as UserRole,
      phone: data.phone,
      address: data.address,
      job_title: data.job_title,
      department: data.department,
      date_joined: data.date_joined,
      profile_picture_url: data.profile_picture_url,
      created_at: data.created_at,
      updated_at: data.updated_at,
    };
  } catch (err) {
    console.error("[getProfileById] Supabase fallback query failed:", err);
    return null;
  }
}

/**
 * Fetch list of all employee profiles with search and pagination.
 * Tries Prisma first with Supabase fallback.
 */
export async function getEmployeesList(search: string = "", page: number = 1, limit: number = 50): Promise<{ employees: UserProfile[]; total: number }> {
  const skip = (page - 1) * limit;

  // 1. Try Prisma
  try {
    const where = search
      ? {
          OR: [
            { full_name: { contains: search, mode: "insensitive" as const } },
            { employee_id: { contains: search, mode: "insensitive" as const } },
            { email: { contains: search, mode: "insensitive" as const } },
            { department: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : {};

    const [profiles, total] = await Promise.all([
      prisma.profile.findMany({
        where,
        orderBy: { created_at: "desc" },
        skip,
        take: limit,
      }),
      prisma.profile.count({ where }),
    ]);

    const employees: UserProfile[] = profiles.map((p) => ({
      id: p.id,
      employee_id: p.employee_id,
      email: p.email,
      full_name: p.full_name,
      role: p.role as UserRole,
      phone: p.phone,
      address: p.address,
      job_title: p.job_title,
      department: p.department,
      date_joined: p.date_joined ? new Date(p.date_joined).toISOString() : null,
      profile_picture_url: p.profile_picture_url,
      created_at: p.created_at ? new Date(p.created_at).toISOString() : null,
      updated_at: p.updated_at ? new Date(p.updated_at).toISOString() : null,
    }));

    return { employees, total };
  } catch (err) {
    console.warn("[getEmployeesList] Prisma query failed, falling back to Supabase:", (err as Error).message);
  }

  // 2. Fallback to Supabase
  try {
    const supabase = createServiceRoleSupabase();
    let query = supabase.from("profiles").select("*", { count: "exact" });

    if (search) {
      query = query.or(
        `full_name.ilike.%${search}%,employee_id.ilike.%${search}%,email.ilike.%${search}%,department.ilike.%${search}%`
      );
    }

    const { data, count, error } = await query
      .order("created_at", { ascending: false })
      .range(skip, skip + limit - 1);

    if (error || !data) {
      return { employees: [], total: 0 };
    }

    const employees: UserProfile[] = (data as any[]).map((p: any) => ({
      id: p.id,
      employee_id: p.employee_id,
      email: p.email,
      full_name: p.full_name,
      role: p.role as UserRole,
      phone: p.phone,
      address: p.address,
      job_title: p.job_title,
      department: p.department,
      date_joined: p.date_joined,
      profile_picture_url: p.profile_picture_url,
      created_at: p.created_at,
      updated_at: p.updated_at,
    }));

    return { employees, total: count ?? employees.length };
  } catch (err) {
    console.error("[getEmployeesList] Supabase fallback query failed:", err);
    return { employees: [], total: 0 };
  }
}
