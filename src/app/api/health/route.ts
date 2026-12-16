/**
 * GET /api/health
 *
 * Health check for load-balancer probes and uptime monitors. It performs a
 * real database round-trip and returns HTTP 503 only when that live DB check
 * fails — a degraded-but-serving configuration (e.g. rate limiter not set) is
 * reported in the body without flipping the probe to unhealthy. Config notes
 * are omitted here (they can describe security gaps); admins see them on
 * /admin/status.
 */
import { NextResponse } from "next/server";
import { runConfigChecks } from "@/lib/status/config-checks";
import { checkDatabase } from "@/lib/status/live-checks";

import { redis } from "@/lib/ai/redis";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Redis (rate limits, caches): ping with a short timeout so a slow cache never hangs the probe. */
async function checkRedis(): Promise<{ state: "OK" | "FAIL" | "NOT_CONFIGURED"; ms?: number }> {
  if (!redis) return { state: "NOT_CONFIGURED" };
  const start = Date.now();
  try {
    await Promise.race([redis.ping(), new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 1500))]);
    return { state: "OK", ms: Date.now() - start };
  } catch {
    return { state: "FAIL", ms: Date.now() - start };
  }
}

export async function GET() {
  const started = Date.now();
  const [{ overall, checks }, db, cache] = await Promise.all([
    Promise.resolve(runConfigChecks()),
    checkDatabase(),
    checkRedis(),
  ]);
  const publicChecks = Object.fromEntries(
    Object.entries(checks).map(([name, check]) => [name, { status: check.status }]),
  );

  // 503 only when the live database check fails. A reachable DB means the app
  // can serve, even if some optional configuration is degraded.
  const dbHealthy = db.state !== "FAIL";

  return NextResponse.json(
    {
      status: dbHealthy ? overall : "unhealthy",
      database: db.state,
      // Rate limits fail closed without Redis, so report it next to the database.
      redis: cache.state,
      latency_ms: Date.now() - started,
      timestamp: new Date().toISOString(),
      environment: process.env.VERCEL_ENV ?? "local",
      checks: publicChecks,
    },
    { status: dbHealthy ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
