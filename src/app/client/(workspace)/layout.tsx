import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerComponentClient } from "@supabase/auth-helpers-nextjs";
import { env } from "@/config/env";
import { workspaceFor } from "@/lib/auth/my-workspaces";
import { getSelfStaffWorkspace } from "@/lib/workspaces/service";
import { ClientPortalShell } from "../components/ClientPortalShell";

/** Another workspace that belongs to the signed-in account, or null when it is this one. */
async function ownWorkspaceElsewhere(): Promise<string | null> {
  try {
    const cookieStore = await cookies();
    const supabase = createServerComponentClient(
      { cookies: () => cookieStore as any },
      { supabaseUrl: env.NEXT_PUBLIC_SUPABASE_URL, supabaseKey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY },
    );
    const { data } = await supabase.auth.getUser();
    if (!data.user || data.user.is_anonymous) return null;
    const own = workspaceFor(await getSelfStaffWorkspace(data.user.id));
    return own.kind === "client" ? null : own.href;
  } catch (error) {
    // The pages check the person themselves and show only their own data.
    console.error("[client layout] the workspace could not be read:", error instanceof Error ? error.message : error);
    return null;
  }
}

/** The Client Workspace is for clients. Admins and employees are taken to their own workspace. */
export default async function ClientPortalLayout({ children }: { children: ReactNode }) {
  const elsewhere = await ownWorkspaceElsewhere();
  if (elsewhere) redirect(elsewhere);
  return <ClientPortalShell>{children}</ClientPortalShell>;
}
