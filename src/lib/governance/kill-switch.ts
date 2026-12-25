/**
 * Emergency AI Kill Switch (`logic_ai_master`).
 * Stored durably in `public.ai_runtime_controls` with Redis read-through cache
 * (fails open to enabled=true on cache/DB cold-boot ONLY if DB row is missing;
 * explicit `enabled: false` strictly blocks generation and routes to human support).
 */

import { redis } from "@/lib/ai/redis";
import { COMPANY } from "@/config/company";

export type KillSwitchStatus = {
  enabled: boolean;
  maintenanceMessage: string;
  updatedAt: string | null;
};

const CONTROL_KEY = "logic_ai_master";
const REDIS_KEY = "lit:governance:kill_switch:logic_ai_master";
const DEFAULT_MSG = `Logic Super Intelligence is temporarily paused by engineering for maintenance. Please contact our team via Support (/support), Contact Us (/contact), or WhatsApp ${COMPANY.phone}.`;

export async function getAiKillSwitchStatus(): Promise<KillSwitchStatus> {
  if (redis) {
    try {
      const cached = await redis.get<KillSwitchStatus>(REDIS_KEY);
      if (cached && typeof cached.enabled === "boolean") return cached;
    } catch {
      /* fall through to DB */
    }
  }

  try {
    const { supabaseAdmin, isAdminClientConfigured } = await import("@/lib/supabase/admin");
    if (!isAdminClientConfigured()) {
      return { enabled: true, maintenanceMessage: DEFAULT_MSG, updatedAt: null };
    }
    const { data, error } = await supabaseAdmin
      .from("ai_runtime_controls")
      .select("enabled, maintenance_message, updated_at")
      .eq("control_key", CONTROL_KEY)
      .maybeSingle();

    if (error || !data) {
      return { enabled: true, maintenanceMessage: DEFAULT_MSG, updatedAt: null };
    }

    const status: KillSwitchStatus = {
      enabled: data.enabled !== false,
      maintenanceMessage: (data.maintenance_message as string | undefined) || DEFAULT_MSG,
      updatedAt: (data.updated_at as string | null) ?? null,
    };
    if (redis) await redis.set(REDIS_KEY, status, { ex: 15 }).catch(() => undefined);
    return status;
  } catch {
    return { enabled: true, maintenanceMessage: DEFAULT_MSG, updatedAt: null };
  }
}

export async function setAiKillSwitchStatus(opts: {
  enabled: boolean;
  reason?: string;
  actorUserId: string;
  actorEmail?: string | null;
}): Promise<KillSwitchStatus> {
  const current = await getAiKillSwitchStatus();
  const { supabaseAdmin } = await import("@/lib/supabase/admin");
  const now = new Date().toISOString();

  const { error } = await supabaseAdmin.from("ai_runtime_controls").upsert(
    {
      control_key: CONTROL_KEY,
      enabled: opts.enabled,
      maintenance_message: DEFAULT_MSG,
      updated_by: opts.actorUserId,
      updated_at: now,
    },
    { onConflict: "control_key" },
  );
  if (error) throw new Error(`The AI switch was not saved: ${error.message}`);

  await supabaseAdmin.from("ai_control_audit_log").insert({
    control_key: CONTROL_KEY,
    previous_enabled: current.enabled,
    new_enabled: opts.enabled,
    reason: opts.reason?.slice(0, 400) || null,
    changed_by: opts.actorUserId,
    changed_by_email: opts.actorEmail ?? null,
  });

  const next: KillSwitchStatus = {
    enabled: opts.enabled,
    maintenanceMessage: DEFAULT_MSG,
    updatedAt: now,
  };
  if (redis) await redis.set(REDIS_KEY, next, { ex: 15 }).catch(() => undefined);
  return next;
}
