import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase, createServiceRoleSupabase } from "@/lib/supabase-server";
import { getProfileById } from "@/lib/profiles";
import prisma from "@/lib/prisma";
import type { ApiResponse, UserProfile } from "@/lib/types";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: targetId } = await params;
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

    const viewerProfile = await getProfileById(user.id);
    if (!viewerProfile) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "Profile not found" },
        { status: 404 }
      );
    }

    // Role check: self or admin can view profile
    if (targetId !== user.id && viewerProfile.role !== "admin") {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "Forbidden: Cannot view another profile" },
        { status: 403 }
      );
    }

    const targetProfile = await getProfileById(targetId);
    if (!targetProfile) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "Target profile not found" },
        { status: 404 }
      );
    }

    // Fetch documents for the profile
    let documents: any[] = [];
    try {
      documents = await prisma.document.findMany({
        where: { user_id: targetId },
        orderBy: { uploaded_at: "desc" },
      });
    } catch {
      const serviceSupabase = createServiceRoleSupabase();
      const { data } = await serviceSupabase
        .from("documents")
        .select("*")
        .eq("user_id", targetId);
      documents = data || [];
    }

    // Fetch salary info if admin or self
    let payroll: any = null;
    try {
      payroll = await prisma.payroll.findFirst({
        where: { user_id: targetId },
        orderBy: { effective_date: "desc" },
      });
    } catch {
      const serviceSupabase = createServiceRoleSupabase();
      const { data } = await serviceSupabase
        .from("payroll")
        .select("*")
        .eq("user_id", targetId)
        .order("effective_date", { ascending: false })
        .limit(1)
        .maybeSingle();
      payroll = data;
    }

    return NextResponse.json<ApiResponse<any>>({
      success: true,
      data: {
        profile: targetProfile,
        documents,
        payroll,
      },
    });
  } catch (error) {
    console.error("[GET /api/profile/[id]] Error:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: (error as Error).message || "Failed to fetch profile" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: targetId } = await params;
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

    const viewerProfile = await getProfileById(user.id);
    if (!viewerProfile) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "Viewer profile not found" },
        { status: 404 }
      );
    }

    const isSelf = targetId === user.id;
    const isAdmin = viewerProfile.role === "admin";

    if (!isSelf && !isAdmin) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "Forbidden: Cannot update another user's profile" },
        { status: 403 }
      );
    }

    const body = await req.json();

    // Field-level role gating:
    // Employee can edit: phone, address, profile_picture_url (photoUrl)
    // Admin can edit: full_name, phone, address, job_title, department, date_joined, profile_picture_url, role
    const employeeAllowed = ["phone", "address", "profile_picture_url", "photoUrl"];
    const adminAllowed = [
      "full_name",
      "phone",
      "address",
      "job_title",
      "department",
      "date_joined",
      "profile_picture_url",
      "photoUrl",
      "role",
    ];

    const allowedFields = isAdmin ? adminAllowed : employeeAllowed;

    const updateData: Record<string, any> = {};

    for (const key of Object.keys(body)) {
      if (allowedFields.includes(key)) {
        if (key === "photoUrl" || key === "profile_picture_url") {
          updateData.profile_picture_url = body[key];
        } else if (key === "date_joined" && body[key]) {
          updateData.date_joined = new Date(body[key]);
        } else {
          updateData[key] = body[key];
        }
      }
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "No editable fields provided for your role" },
        { status: 400 }
      );
    }

    updateData.updated_at = new Date();

    // 1. Try Prisma update
    let updatedProfile: UserProfile | null = null;
    try {
      const res = await prisma.profile.update({
        where: { id: targetId },
        data: updateData,
      });

      updatedProfile = {
        id: res.id,
        employee_id: res.employee_id,
        email: res.email,
        full_name: res.full_name,
        role: res.role as any,
        phone: res.phone,
        address: res.address,
        job_title: res.job_title,
        department: res.department,
        date_joined: res.date_joined ? new Date(res.date_joined).toISOString() : null,
        profile_picture_url: res.profile_picture_url,
        created_at: res.created_at ? new Date(res.created_at).toISOString() : null,
        updated_at: res.updated_at ? new Date(res.updated_at).toISOString() : null,
      };
    } catch (err) {
      console.warn("[PATCH /api/profile/[id]] Prisma failed, trying Supabase:", (err as Error).message);
    }

    // 2. Supabase fallback if Prisma failed
    if (!updatedProfile) {
      const serviceSupabase = createServiceRoleSupabase();
      const { data, error } = await serviceSupabase
        .from("profiles")
        .update(updateData)
        .eq("id", targetId)
        .select()
        .single();

      if (error || !data) {
        throw new Error(error?.message || "Failed to update profile via Supabase fallback");
      }

      updatedProfile = data as UserProfile;
    }

    return NextResponse.json<ApiResponse<UserProfile>>({
      success: true,
      data: updatedProfile,
      message: "Profile updated successfully",
    });
  } catch (error) {
    console.error("[PATCH /api/profile/[id]] Error:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: (error as Error).message || "Failed to update profile" },
      { status: 500 }
    );
  }
}
