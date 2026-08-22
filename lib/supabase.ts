import { createBrowserClient } from "@supabase/ssr";

// ---------------------------------------------------------------------------
// Browser / Client-Component Supabase Client
// ---------------------------------------------------------------------------
// Use this in Client Components ("use client").
// It reads cookies automatically via the browser's document.cookie API.

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
