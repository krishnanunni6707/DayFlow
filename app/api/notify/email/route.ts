import { NextRequest, NextResponse } from "next/server";
import { sendLeaveDecisionEmail } from "@/lib/notify";
import type { ApiResponse } from "@/lib/types";

/**
 * POST /api/notify/email
 * Body: { to: string; status: 'approved' | 'rejected'; comment?: string }
 */
export async function POST(request: NextRequest) {
  try {
    let body: any;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "Invalid JSON body." },
        { status: 400 }
      );
    }

    const { to, status, comment } = body;

    if (!to || !status) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: "'to' and 'status' fields are required." },
        { status: 400 }
      );
    }

    await sendLeaveDecisionEmail(to, status, comment);

    return NextResponse.json<ApiResponse>({
      success: true,
      message: "Email notification triggered successfully.",
    });
  } catch (err) {
    console.error("[POST /api/notify/email] Error:", err);
    return NextResponse.json<ApiResponse>(
      { success: false, error: (err as Error).message || "Failed to send email." },
      { status: 500 }
    );
  }
}
