import { supabaseAdmin, isAdminClientConfigured } from "@/lib/supabase/admin";
import { redis } from "@/lib/ai/redis";
import { OPEN_ROLES } from "@/data/jobsRolesData";

export interface FilledRoleMember {
  roleId: string;
  fullName: string;
  jobTitle: string;
  department: string;
  avatarUrl: string | null;
  bio: string;
}

const CACHE_KEY = "jobs:filled:roles:v1";

function matchRoleId(jobTitle: string): string | null {
  const norm = jobTitle.trim().toLowerCase();
  for (const r of OPEN_ROLES) {
    if (
      r.id.toLowerCase() === norm ||
      r.title.toLowerCase() === norm ||
      norm.includes(r.title.toLowerCase()) ||
      r.title.toLowerCase().includes(norm)
    ) {
      return r.id;
    }
  }
  return null;
}

export async function invalidateFilledRolesCache(): Promise<void> {
  if (redis) {
    try {
      await redis.del(CACHE_KEY);
    } catch {
      // non-fatal
    }
  }
  // The jobs pages are cached for an hour; show a newly filled role now.
  try {
    const { revalidatePath } = await import("next/cache");
    revalidatePath("/jobs", "layout");
  } catch {
    // outside a request (scripts, tests): the hourly refresh catches up
  }
}

export async function getFilledRolesMap(): Promise<Record<string, FilledRoleMember>> {
  if (redis) {
    try {
      const cached = await redis.get<Record<string, FilledRoleMember>>(CACHE_KEY);
      if (cached && typeof cached === "object") {
        return cached;
      }
    } catch {
      // fall through to DB
    }
  }

  if (!isAdminClientConfigured()) return {};

  try {
    const { data: employees, error } = await supabaseAdmin
      .from("staff_employees")
      .select("auth_user_id, full_name, job_title, department, employment_status")
      .eq("employment_status", "active");

    if (error || !employees || employees.length === 0) {
      return {};
    }

    const userIds = employees.map((e) => e.auth_user_id).filter(Boolean);
    const { data: profiles } = await supabaseAdmin
      .from("profiles")
      .select("id, role, avatar_url")
      .in("id", userIds);

    const profileMap = new Map<string, { role?: string; avatar_url?: string | null }>();
    for (const p of profiles || []) {
      profileMap.set(p.id, p);
    }

    const filledMap: Record<string, FilledRoleMember> = {};

    for (const emp of employees) {
      const prof = profileMap.get(emp.auth_user_id);
      if (prof?.role === "super_admin") continue;

      const matchedRoleId = matchRoleId(emp.job_title || "");
      if (!matchedRoleId) continue;

      let avatarUrl: string | null = prof?.avatar_url || null;
      if (!avatarUrl && emp.auth_user_id) {
        try {
          const { data: authData } = await supabaseAdmin.auth.admin.getUserById(
            emp.auth_user_id
          );
          const meta = authData?.user?.user_metadata as Record<string, unknown> | undefined;
          const googleAvatar =
            (typeof meta?.avatar_url === "string" && meta.avatar_url) ||
            (typeof meta?.picture === "string" && meta.picture) ||
            null;
          if (googleAvatar) avatarUrl = googleAvatar;
        } catch {
          // ignore auth lookup failure
        }
      }

      const roleDef = OPEN_ROLES.find((r) => r.id === matchedRoleId);
      filledMap[matchedRoleId] = {
        roleId: matchedRoleId,
        fullName: emp.full_name,
        jobTitle: emp.job_title || roleDef?.title || "Leadership Seat",
        department: emp.department || "Leadership",
        avatarUrl,
        bio:
          roleDef?.summary ||
          `${emp.full_name} leads ${emp.department || "operations"} at Logic Intelligence Technologies.`,
      };
    }

    if (redis) {
      try {
        await redis.set(CACHE_KEY, filledMap, { ex: 300 });
      } catch {
        // non-fatal
      }
    }

    return filledMap;
  } catch {
    return {};
  }
}
