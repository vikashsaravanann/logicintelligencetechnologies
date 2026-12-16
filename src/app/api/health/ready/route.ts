/**
 * GET /api/health/ready
 *
 * Readiness probe for load balancers and deployment gates.
 * Verifies live Supabase PostgreSQL round-trip, Upstash Redis ping (when configured),
 * and critical server environment config with strict 1500ms timeouts.
 */
import { NextResponse } from "next/server";
import { runConfigChecks } from "@/lib/status/config-checks";
import { checkDatabase } from "@/lib/status/live-checks";
import { redis } from "@/lib/ai/redis";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

async function pingRedis(): Promise<{ state: "OK" | "FAIL" | "NOT_CONFIGURED"; ms?: number }> {
  if (!redis) return { state: "NOT_CONFIGURED" };
  const start = Date.now();
  try {
    await Promise.race([
      redis.ping(),
      new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 1500)),
    ]);
    return { state: "OK", ms: Date.now() - start };
  } catch {
    return { state: "FAIL", ms: Date.now() - start };
  }
}

export async function GET() {
  const started = Date.now();
  const [config, db, cache] = await Promise.all([
    Promise.resolve(runConfigChecks()),
    checkDatabase(),
    pingRedis(),
  ]);

  const dbReady = db.state === "PASS";
  const redisReady = cache.state !== "FAIL";
  const ready = dbReady && redisReady;

  return NextResponse.json(
    {
      ready,
      status: ready ? "ready" : "not_ready",
      dependencies: {
        database: { state: db.state, latency_ms: db.latencyMs ?? null },
        redis: { state: cache.state, latency_ms: cache.ms ?? null },
        config: config.overall,
      },
      latency_ms: Date.now() - started,
      timestamp: new Date().toISOString(),
    },
    { status: ready ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
