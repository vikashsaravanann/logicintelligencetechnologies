import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { isSupabaseLive } from "@/lib/email/config";

export type LiveState = "PASS" | "FAIL" | "NOT CONFIGURED";

export interface LiveCheck {
  state: LiveState;
  note?: string;
  latencyMs?: number;
}

/**
 * A real database round-trip (not just an env-var presence check). Runs a tiny
 * head query against profiles. Used by /api/health to decide a true 503 and by
 * /admin/status to show a live result.
 */
export async function checkDatabase(): Promise<LiveCheck> {
  if (!isSupabaseLive()) {
    return { state: "NOT CONFIGURED", note: "Supabase env vars missing or placeholder" };
  }
  const started = Date.now();
  try {
    const queryPromise = supabaseAdmin
      .from("profiles")
      .select("id", { head: true })
      .limit(1);

    const timeoutPromise = new Promise<{ error: Error }>((_, reject) =>
      setTimeout(() => reject(new Error("Database query timed out")), 2500),
    );

    const { error } = (await Promise.race([queryPromise, timeoutPromise])) as {
      error: Error | null;
    };

    const latencyMs = Date.now() - started;
    if (error) return { state: "FAIL", note: error.message, latencyMs };
    return { state: "PASS", latencyMs };
  } catch (err) {
    return { state: "FAIL", note: err instanceof Error ? err.message : "query failed" };
  }
}

/** Asks Redis once and measures the answer. */
export async function checkRedis(): Promise<{ state: LiveState; latencyMs: number | null }> {
  const { redis, withRedisTimeout } = await import("@/lib/ai/redis");
  if (!redis) return { state: "NOT CONFIGURED", latencyMs: null };
  const started = Date.now();
  try {
    await withRedisTimeout(redis.ping());
    return { state: "PASS", latencyMs: Date.now() - started };
  } catch {
    return { state: "FAIL", latencyMs: null };
  }
}
