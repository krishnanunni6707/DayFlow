import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase-server";

export default async function EmployeeProfileRedirect() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  redirect(`/profile/${user.id}`);
}
