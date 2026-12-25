import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerComponentClient } from "@supabase/auth-helpers-nextjs";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { env } from "@/config/env";

/** The signed-in person of a client portal page. What they may see is read in ./documents.ts, always by their account id or confirmed email. */

export interface PortalContext {
  supabase: SupabaseClient;
  user: User;
}

export async function getPortalContext(currentPath: string): Promise<PortalContext> {
  const cookieStore = await cookies();
  const supabase = createServerComponentClient(
    { cookies: () => cookieStore as any },
    { supabaseUrl: env.NEXT_PUBLIC_SUPABASE_URL, supabaseKey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY },
  );
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) redirect(`/login?next=${encodeURIComponent(currentPath)}`);
  return { supabase, user: data.user };
}
