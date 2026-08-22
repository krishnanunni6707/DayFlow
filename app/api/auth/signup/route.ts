import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import type { SignUpBody, ApiResponse } from "@/lib/types";

/**
 * POST /api/auth/signup
 *
 * Creates a new Supabase Auth user with employee_id, role, and full_name
 * embedded in user_metadata. The handle_new_user Postgres trigger will
 * auto-insert a matching row in the profiles table.
 *
 * Body: SignUpBody
 * Response: ApiResponse<{ user_id: string }>
 */
export async function POST(request: NextRequest) {
  let body: SignUpBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json<ApiResponse>(
      { success: false, error: "Invalid JSON body." },
      { status: 400 }
    );
  }

  const { employee_id, full_name, email, password, role } = body;

  // ── Validation ────────────────────────────────────────────────────────────
  if (!employee_id?.trim()) {
    return NextResponse.json<ApiResponse>(
      { success: false, error: "employee_id is required." },
      { status: 400 }
    );
  }
  if (!email?.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json<ApiResponse>(
      { success: false, error: "A valid email address is required." },
      { status: 400 }
    );
  }
  if (!password || password.length < 8) {
    return NextResponse.json<ApiResponse>(
      { success: false, error: "Password must be at least 8 characters." },
      { status: 400 }
    );
  }
  if (!["employee", "admin"].includes(role)) {
    return NextResponse.json<ApiResponse>(
      { success: false, error: "Role must be 'employee' or 'admin'." },
      { status: 400 }
    );
  }

  // ── Supabase signup ───────────────────────────────────────────────────────
  // We use the anon client here — signUp with email verification is a public
  // operation. The trigger handle_new_user reads raw_user_meta_data to create
  // the profiles row.
  const response = NextResponse.next();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookies) =>
          cookies.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          ),
      },
    }
  );

  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: {
        employee_id: employee_id.trim(),
        full_name: full_name?.trim() ?? null,
        role,
      },
    },
  });

  if (error) {
    // Log raw error to server console for debugging
    console.error("[signup] Supabase error:", error.message, error.code ?? "");

    // Translate common Supabase error codes to user-friendly messages
    const message =
      error.message.includes("already registered") ||
      error.message.includes("already been registered")
        ? "An account with this email already exists."
        : error.message.includes("Database error")
        ? "Database setup incomplete — profiles table or trigger may be missing. Check server logs."
        : error.message;
    return NextResponse.json<ApiResponse>(
      { success: false, error: message },
      { status: 400 }
    );
  }

  if (!data.user) {
    return NextResponse.json<ApiResponse>(
      { success: false, error: "Sign up failed — no user returned." },
      { status: 500 }
    );
  }

  return NextResponse.json<ApiResponse<{ user_id: string }>>(
    {
      success: true,
      data: { user_id: data.user.id },
      message: "Account created. Please verify your email.",
    },
    { status: 201 }
  );
}
