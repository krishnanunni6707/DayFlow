import { createServerSupabase } from "@/lib/supabase-server";
import { redirect } from "next/navigation";
import type { UserRole } from "@/lib/types";

/**
 * Root page — server component that redirects based on auth state.
 * Middleware also handles this, but this acts as a fallback.
 */
export default async function HomePage() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const role = (user.user_metadata?.role as UserRole | undefined) ?? "employee";
  if (role === "admin") {
    redirect("/dashboard/admin");
  }
  redirect("/dashboard/employee");
}
