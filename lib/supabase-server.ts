import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// ---------------------------------------------------------------------------
// Server / API-Route Supabase Client
// ---------------------------------------------------------------------------
// Use this in Server Components, Route Handlers, and Server Actions.
// Never import this file from a Client Component.

export async function createServerSupabase() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // setAll is called from a Server Component — safe to ignore.
            // Middleware keeps the session fresh regardless.
          }
        },
      },
    }
  );
}

// ---------------------------------------------------------------------------
// Service-Role Client (admin operations — bypasses RLS)
// ---------------------------------------------------------------------------
// Only use server-side. Never expose SUPABASE_SERVICE_ROLE_KEY client-side.

export function createServiceRoleSupabase() {
  const { createClient } = require("@supabase/supabase-js");
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}
