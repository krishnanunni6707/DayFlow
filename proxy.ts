import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { UserRole } from "@/lib/types";

// ---------------------------------------------------------------------------
// Route protection matrix
// ---------------------------------------------------------------------------
const PROTECTED_ROUTES: Record<string, UserRole[]> = {
  "/dashboard/employee": ["employee", "admin"],
  "/dashboard/admin": ["admin"],
};

// Routes only reachable when NOT authenticated
const PUBLIC_AUTH_ROUTES = ["/login", "/signup"];

// Routes reachable when authenticated but email not verified
const VERIFY_ROUTE = "/verify-email";

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  // Build a Supabase client that can read/write session cookies in middleware.
  // IMPORTANT: Do NOT move any logic between createServerClient and getUser().
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // getUser() validates the JWT with Supabase Auth server — never trust only
  // the local cookie without this call.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  // Helper: build a redirect response that preserves cookies
  function redirect(path: string) {
    const url = request.nextUrl.clone();
    url.pathname = path;
    const res = NextResponse.redirect(url);
    // Forward any session cookies set during getUser()
    supabaseResponse.cookies.getAll().forEach(({ name, value }) => {
      res.cookies.set(name, value);
    });
    return res;
  }

  // ── Unauthenticated user ──────────────────────────────────────────────────
  if (!user) {
    // Allow public auth routes and root (which redirects to /login)
    if (
      PUBLIC_AUTH_ROUTES.includes(pathname) ||
      pathname === "/"
    ) {
      return supabaseResponse;
    }
    // Everything else requires a session
    return redirect("/login");
  }

  // ── Authenticated user ────────────────────────────────────────────────────
  const role = (user.user_metadata?.role as UserRole | undefined) ?? "employee";
  const emailVerified = user.email_confirmed_at != null;

  // Block unverified users from dashboards (allow /verify-email and auth routes)
  if (!emailVerified && !pathname.startsWith(VERIFY_ROUTE) && !PUBLIC_AUTH_ROUTES.includes(pathname)) {
    return redirect(VERIFY_ROUTE);
  }

  // Redirect away from auth pages when already logged in
  if (PUBLIC_AUTH_ROUTES.includes(pathname)) {
    const dest =
      role === "admin" ? "/dashboard/admin" : "/dashboard/employee";
    return redirect(dest);
  }

  // Redirect root to role-appropriate dashboard
  if (pathname === "/") {
    const dest =
      role === "admin" ? "/dashboard/admin" : "/dashboard/employee";
    return redirect(dest);
  }

  // Check protected route permissions
  for (const [route, allowedRoles] of Object.entries(PROTECTED_ROUTES)) {
    if (pathname.startsWith(route)) {
      if (!allowedRoles.includes(role)) {
        // Employee hitting /dashboard/admin → send to their dashboard
        const dest =
          role === "admin" ? "/dashboard/admin" : "/dashboard/employee";
        return redirect(dest);
      }
      break;
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimisation)
     * - favicon.ico, sitemap.xml, robots.txt
     * - public assets
     */
    "/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
