import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase, createServiceRoleSupabase } from "@/lib/supabase-server";
import { getProfileById } from "@/lib/profiles";
import prisma from "@/lib/prisma";
import type { ApiResponse } from "@/lib/types";

export async function POST(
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
    const isSelf = targetId === user.id;
    const isAdmin = viewerProfile?.role === "admin";

    if (!isSelf && !isAdmin) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "Forbidden: Cannot upload document for another profile" },
        { status: 403 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const type = (formData.get("type") as string) || "document"; // "photo" | "document"

    if (!file) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "No file provided" },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const fileExt = file.name.split(".").pop() || "bin";
    const fileName = `${targetId}/${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
    const bucketName = type === "photo" ? "avatars" : "documents";

    let fileUrl = "";

    try {
      const serviceSupabase = createServiceRoleSupabase();

      // Ensure bucket exists (ignore error if already exists)
      await serviceSupabase.storage.createBucket(bucketName, { public: true });

      const { data: uploadData, error: uploadError } = await serviceSupabase.storage
        .from(bucketName)
        .upload(fileName, buffer, {
          contentType: file.type || "application/octet-stream",
          upsert: true,
        });

      if (uploadError) {
        console.warn("[Document Upload] Supabase storage upload warning:", uploadError.message);
        // Data URL fallback if storage fails
        const base64 = buffer.toString("base64");
        fileUrl = `data:${file.type || "image/png"};base64,${base64}`;
      } else {
        const { data: publicUrlData } = serviceSupabase.storage
          .from(bucketName)
          .getPublicUrl(uploadData.path);
        fileUrl = publicUrlData.publicUrl;
      }
    } catch (storageErr) {
      console.warn("[Document Upload] Storage exception, fallback to base64 data URL:", storageErr);
      const base64 = buffer.toString("base64");
      fileUrl = `data:${file.type || "image/png"};base64,${base64}`;
    }

    if (type === "photo") {
      // Update profile_picture_url
      try {
        await prisma.profile.update({
          where: { id: targetId },
          data: { profile_picture_url: fileUrl },
        });
      } catch {
        const serviceSupabase = createServiceRoleSupabase();
        await serviceSupabase
          .from("profiles")
          .update({ profile_picture_url: fileUrl })
          .eq("id", targetId);
      }

      return NextResponse.json<ApiResponse<any>>({
        success: true,
        data: { profile_picture_url: fileUrl },
        message: "Profile photo updated successfully",
      });
    } else {
      // Save document record
      let docRecord: any = null;
      try {
        docRecord = await prisma.document.create({
          data: {
            user_id: targetId,
            file_name: file.name,
            file_url: fileUrl,
          },
        });
      } catch {
        const serviceSupabase = createServiceRoleSupabase();
        const { data } = await serviceSupabase
          .from("documents")
          .insert({
            user_id: targetId,
            file_name: file.name,
            file_url: fileUrl,
          })
          .select()
          .single();
        docRecord = data;
      }

      return NextResponse.json<ApiResponse<any>>({
        success: true,
        data: docRecord,
        message: "Document uploaded successfully",
      });
    }
  } catch (error) {
    console.error("[POST /api/profile/[id]/documents] Error:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: (error as Error).message || "Failed to upload file" },
      { status: 500 }
    );
  }
}
