import { createClientComponentClient } from "@supabase/auth-helpers-nextjs";

/**
 * Client component client helper with safe fallback during static build prerendering.
 */
export function getClientSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder-domain.supabase.co";
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.dummy";
  return createClientComponentClient({
    supabaseUrl: url,
    supabaseKey: key,
  });
}
