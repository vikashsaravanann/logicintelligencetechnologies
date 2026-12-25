import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";
import { activeGrants } from "./activation";

/** The modules that the Super Admin gave to this person's workspace today. An inactive workspace has none. */
export async function staffModules(userId: string): Promise<string[]> {
  const workspace = await must(supabaseAdmin.from("staff_workspaces").select("id").eq("owner_user_id", userId).eq("status", "active").maybeSingle());
  if (!workspace) return [];
  return activeGrants(await must(supabaseAdmin.from("staff_workspace_permissions").select("capability_id, revoked_at, expires_at").eq("workspace_id", workspace.id)));
}

/**
 * Whether somebody may use a module. The menu and the pages of the staff workspace follow the modules, not the base role,
 * so saving has to follow them too: an Engineering Manager with the drafts module may save a draft, and an operations
 * account without it may not.
 */
export async function mayUseModule(session: { userId: string; role: string }, module: string): Promise<boolean> {
  return session.role === "super_admin" || (await staffModules(session.userId)).includes(module);
}
