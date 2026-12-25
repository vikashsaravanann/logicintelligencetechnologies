import "server-only";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import {
  createRouteHandlerClient,
  createServerComponentClient,
} from "@supabase/auth-helpers-nextjs";
import type { SupabaseClient } from "@supabase/supabase-js";
import { env } from "@/config/env";
import { isStaffRole, hasCapability, type StaffRole, type Capability } from "@/config/roles";
import { recordAdminAction } from "@/lib/admin/audit";

export interface StaffSession {
  userId: string;
  email: string | null;
  role: StaffRole;
}

async function resolveStaff(supabase: SupabaseClient): Promise<StaffSession | null> {
  let userId: string | null = null;
  let email: string | null = null;
  try {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return null;
    if (data.user.is_anonymous || !data.user.email_confirmed_at) return null;
    userId = data.user.id;
    email = data.user.email ?? null;
  } catch {
    return null;
  }
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();
  if (error || !profile || !isStaffRole(profile.role)) return null;

  // For non-super_admin staff members, verify workspace and employment status are not suspended/revoked
  if (profile.role !== "super_admin") {
    try {
      const { data: ws, error: wsError } = await supabase
        .from("staff_workspaces")
        .select("status")
        .eq("owner_user_id", userId)
        .maybeSingle();

      // Without an answer nobody can say that this person is not suspended, so access waits.
      if (wsError) return null;
      if (ws && ["suspended", "revoked", "archived"].includes(ws.status)) {
        return null;
      }

      const { data: emp, error: empError } = await supabase
        .from("staff_employees")
        .select("employment_status")
        .eq("auth_user_id", userId)
        .maybeSingle();

      if (empError) return null;
      if (emp && ["suspended", "offboarded"].includes(emp.employment_status)) {
        return null;
      }
    } catch {
      return null;
    }
  }

  return { userId, email, role: profile.role };
}

async function serverClient() {
  const cookieStore = await cookies();
  return createServerComponentClient(
    { cookies: () => cookieStore as never },
    { supabaseUrl: env.NEXT_PUBLIC_SUPABASE_URL, supabaseKey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY },
  );
}

async function routeClient() {
  const cookieStore = await cookies();
  return createRouteHandlerClient(
    { cookies: () => cookieStore as never },
    { supabaseUrl: env.NEXT_PUBLIC_SUPABASE_URL, supabaseKey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY },
  );
}

/** Signed-in staff member, or null. Server components. */
export async function getStaffSession(): Promise<StaffSession | null> {
  try {
    return await resolveStaff(await serverClient());
  } catch {
    return null;
  }
}

/** Require any staff role for a page. Redirects non-staff. */
export async function requireStaffPage(currentPath: string): Promise<StaffSession> {
  const session = await getStaffSession();
  if (!session) {
    const supabase = await serverClient();
    const { data } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }) as never);
    if (data?.user && !data.user.is_anonymous) {
      // Signed in but not staff (unconfirmed handled upstream): show why.
      redirect("/settings");
    }
    redirect(`/login?next=${encodeURIComponent(currentPath)}`);
  }
  return session;
}

/** Super Admin area layout guard: only an active super_admin renders; others get a 404. */
export async function requireSuperAdminPage(): Promise<StaffSession> {
  const session = await getStaffSession();
  if (!session || session.role !== "super_admin") notFound();
  return session;
}

/**
 * Guard for Super Admin pages (everything under /admin). Only an active
 * super_admin passes; everyone else, including other staff roles, gets a 404.
 * The capability is still checked so the matrix stays the single source of truth.
 */
export async function requireCapabilityPage(cap: Capability, _currentPath: string): Promise<StaffSession> {
  const session = await getStaffSession();
  if (!session || session.role !== "super_admin" || !hasCapability(session.role, cap)) {
    notFound();
  }
  return session;
}

/** Require a capability for a server action; audits a denial then throws. */
/**
 * Guard for Super Admin portal server actions. Server actions can be invoked
 * directly, so the Super Admin role is checked here too, not only in the layout.
 */
export async function requireCapabilityAction(cap: Capability, action: string): Promise<StaffSession> {
  const session = await getStaffSession();
  if (!session || session.role !== "super_admin" || !hasCapability(session.role, cap)) {
    await recordAdminAction({
      actor: session ? { userId: session.userId, email: session.email, role: session.role } : null,
      action,
      capability: cap,
      outcome: "denied",
    });
    throw new Error("Forbidden: you do not have permission for this action.");
  }
  return session;
}

export type CapabilityApiResult =
  | { ok: true; session: StaffSession }
  | { ok: false; status: number; message: string };

/** Require a capability for an API route. */
export async function requireCapabilityApi(_req: Request, cap: Capability): Promise<CapabilityApiResult> {
  let session: StaffSession | null = null;
  try {
    session = await resolveStaff(await routeClient());
  } catch {
    return { ok: false, status: 503, message: "Authorization service unavailable" };
  }
  if (!session) return { ok: false, status: 401, message: "Unauthorized" };
  // Super Admin APIs: other staff roles get the same 404 as an unknown route.
  let isAdminApi = false;
  try {
    isAdminApi = new URL(_req.url).pathname.toLowerCase().startsWith("/api/admin");
  } catch {
    isAdminApi = false;
  }
  if (isAdminApi && session.role !== "super_admin") {
    return { ok: false, status: 404, message: "Not found" };
  }
  if (!hasCapability(session.role, cap)) {
    return { ok: false, status: 403, message: "Forbidden: missing capability" };
  }
  return { ok: true, session };
}

/**
 * The signed-in, verified (non-anonymous) user's id for API routes, or null.
 * Used to tie public purchases and bookings to the buyer's account so they
 * show up in /settings even when a different email is typed at checkout.
 */
export async function getSignedInUserId(): Promise<string | null> {
  try {
    const supabase = await routeClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || user.is_anonymous || !user.email_confirmed_at) return null;
    return user.id;
  } catch {
    return null;
  }
}
