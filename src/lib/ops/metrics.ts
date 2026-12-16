import "server-only";
import { redis } from "@/lib/ai/redis";
import { log } from "./log";

/**
 * Lightweight Upstash Redis metrics + circuit breaker for serverless routes.
 * Fails gracefully when Redis is unconfigured so observability never blocks requests.
 */

function hourBucket(now = new Date()): string {
  return now.toISOString().slice(0, 13); // YYYY-MM-DDTHH
}

export async function recordApiMetric(route: string, ok: boolean, latencyMs?: number): Promise<void> {
  if (!redis) return;
  const bucket = hourBucket();
  const safeRoute = route.replace(/[^a-z0-9_.:-]/gi, "_").slice(0, 60);
  try {
    const p = redis.pipeline();
    p.incr(`ops:req:${bucket}`);
    p.expire(`ops:req:${bucket}`, 48 * 3600);
    p.incr(`ops:route:${safeRoute}:${bucket}`);
    p.expire(`ops:route:${safeRoute}:${bucket}`, 48 * 3600);
    if (!ok) {
      p.incr(`ops:err:${bucket}`);
      p.expire(`ops:err:${bucket}`, 48 * 3600);
    }
    if (typeof latencyMs === "number" && latencyMs > 3000) {
      p.incr(`ops:slow:${bucket}`);
      p.expire(`ops:slow:${bucket}`, 48 * 3600);
      log("warn", "ops.slow_endpoint", { route: safeRoute, latency_ms: latencyMs });
    }
    await p.exec();
  } catch {
    /* telemetry is best-effort */
  }
}

export async function getHourlyOpsSnapshot(): Promise<{
  redisConfigured: boolean;
  requestsLastHour: number;
  errorsLastHour: number;
  slowLastHour: number;
}> {
  if (!redis) {
    return { redisConfigured: false, requestsLastHour: 0, errorsLastHour: 0, slowLastHour: 0 };
  }
  const bucket = hourBucket();
  try {
    const [req, err, slow] = await redis.mget<[number | null, number | null, number | null]>(
      `ops:req:${bucket}`,
      `ops:err:${bucket}`,
      `ops:slow:${bucket}`,
    );
    return {
      redisConfigured: true,
      requestsLastHour: Number(req ?? 0),
      errorsLastHour: Number(err ?? 0),
      slowLastHour: Number(slow ?? 0),
    };
  } catch {
    return { redisConfigured: true, requestsLastHour: 0, errorsLastHour: 0, slowLastHour: 0 };
  }
}

/**
 * Simple Redis-backed circuit breaker for outbound upstream dependencies.
 * Opens for `cooldownSec` after `threshold` consecutive failures.
 */
export async function isCircuitOpen(name: string): Promise<boolean> {
  if (!redis) return false;
  try {
    const val = await redis.get<string>(`ops:cb:open:${name}`);
    return val === "1";
  } catch {
    return false;
  }
}

export async function recordCircuitOutcome(name: string, ok: boolean, threshold = 5, cooldownSec = 30): Promise<void> {
  if (!redis) return;
  try {
    if (ok) {
      await redis.del(`ops:cb:fail:${name}`, `ops:cb:open:${name}`);
      return;
    }
    const fails = await redis.incr(`ops:cb:fail:${name}`);
    await redis.expire(`ops:cb:fail:${name}`, cooldownSec * 2);
    if (fails >= threshold) {
      await redis.set(`ops:cb:open:${name}`, "1", { ex: cooldownSec });
      log("warn", "ops.circuit_opened", { dependency: name, fails, cooldown_sec: cooldownSec });
    }
  } catch {
    /* best-effort */
  }
}
