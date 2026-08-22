import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import type { ApiResponse, LoginResponseData, UserRole } from "@/lib/types";

/**
 * POST /api/auth/login
 *
 * Thin wrapper around Supabase signInWithPassword, primarily used to
 * determine the redirect target for server-side or non-JS flows.
 * The typical client-side flow uses the Supabase browser SDK directly
 * (see app/(auth)/login/page.tsx).
 *
 * Body: { email: string; password: string }
 * Response: ApiResponse<LoginResponseData>
 */
export async function POST(request: NextRequest) {
  let body: { email?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json<ApiResponse>(
      { success: false, error: "Invalid JSON body." },
      { status: 400 }
    );
  }

  const { email, password } = body;

  if (!email || !password) {
    return NextResponse.json<ApiResponse>(
      { success: false, error: "Email and password are required." },
      { status: 400 }
    );
  }

  // Create a response object so we can forward Set-Cookie headers
  const res = new NextResponse();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookies) =>
          cookies.forEach(({ name, value, options }) =>
            res.cookies.set(name, value, options)
          ),
      },
    }
  );

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error || !data.user) {
    return NextResponse.json<ApiResponse>(
      { success: false, error: error?.message ?? "Invalid credentials." },
      { status: 401 }
    );
  }

  const role =
    (data.user.user_metadata?.role as UserRole | undefined) ?? "employee";
  const redirectTo =
    role === "admin" ? "/dashboard/admin" : "/dashboard/employee";

  // Clone the cookies from our proxy response into the JSON response
  const jsonResponse = NextResponse.json<ApiResponse<LoginResponseData>>(
    { success: true, data: { role, redirectTo } },
    { status: 200 }
  );
  res.cookies.getAll().forEach(({ name, value }) =>
    jsonResponse.cookies.set(name, value)
  );

  return jsonResponse;
}
