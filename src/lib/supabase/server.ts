import "server-only";
import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs";
import { cookies } from "next/headers";
import { env } from "@/config/env";

/**
 * Server-side Supabase client for Route Handlers and Server Components.
 * Reads and writes session cookies to maintain auth state across requests.
 *
 * SECURITY RULES:
 * - Server-only (enforced by "server-only" import above).
 * - Uses the public anon key — subject to Row Level Security.
 * - For operations requiring elevated privileges, use createAdminClient() from ./admin.
 *
 * Usage in Route Handlers:
 *   const supabase = await createServerClient();
 *   const { data: { session } } = await supabase.auth.getSession();
 */
export async function createServerClient() {
  const cookieStore = await cookies();
  // Server Components may read cookies but not write them. When Supabase refreshes
  // a session during a page render it tries to save the new cookie, which Next
  // rejects with "Cookies can only be modified in a Server Action or Route
  // Handler" and the page fails with a 500. The middleware already refreshes the
  // session cookie on every request, so a skipped write here is safe.
  const safeStore = {
    get: (name: string) => cookieStore.get(name),
    getAll: () => cookieStore.getAll(),
    has: (name: string) => cookieStore.has(name),
    set: (...args: Parameters<typeof cookieStore.set>) => {
      try {
        cookieStore.set(...args);
      } catch {
        /* read-only during render */
      }
    },
    delete: (...args: Parameters<typeof cookieStore.delete>) => {
      try {
        cookieStore.delete(...args);
      } catch {
        /* read-only during render */
      }
    },
  };
  return createRouteHandlerClient(
    { cookies: () => safeStore as any },
    {
      supabaseUrl: env.NEXT_PUBLIC_SUPABASE_URL,
      supabaseKey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    }
  );
}
