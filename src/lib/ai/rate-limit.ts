import { redis } from './redis';

const buckets = new Map<string, number[]>();

export function clientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "";
  return fwd.split(",")[0]?.trim() || "unknown";
}

export type RateLimitStatus = {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetSeconds: number;
};

export function rateLimitHeaders(status: RateLimitStatus): Record<string, string> {
  const headers: Record<string, string> = {
    "X-RateLimit-Limit": String(status.limit),
    "X-RateLimit-Remaining": String(Math.max(0, status.remaining)),
    "X-RateLimit-Reset": String(status.resetSeconds),
  };
  if (!status.allowed) {
    headers["Retry-After"] = String(Math.max(1, status.resetSeconds));
  }
  return headers;
}

/**
 * Atomic Redis sliding window returning remaining quota and retry timing.
 * Production fails closed when Redis is unavailable.
 */
export async function checkRateLimit(key: string, limit: number, windowMs: number): Promise<RateLimitStatus> {
  const now = Date.now();
  const resetSeconds = Math.max(1, Math.ceil(windowMs / 1000));

  if (redis) {
    try {
      const res = await redis.eval(`
        redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', ARGV[1] - ARGV[2])
        local count = redis.call('ZCARD', KEYS[1])
        if count >= tonumber(ARGV[3]) then return {0, 0} end
        redis.call('ZADD', KEYS[1], ARGV[1], ARGV[4])
        redis.call('PEXPIRE', KEYS[1], ARGV[2])
        return {1, tonumber(ARGV[3]) - (count + 1)}
      `, [key], [now, windowMs, limit, crypto.randomUUID()]) as [number, number] | number;
      if (Array.isArray(res)) {
        return {
          allowed: Number(res[0]) === 1,
          limit,
          remaining: Math.max(0, Number(res[1] ?? 0)),
          resetSeconds,
        };
      }
      const allowed = Number(res) === 1;
      return { allowed, limit, remaining: allowed ? Math.max(0, limit - 1) : 0, resetSeconds };
    } catch {
      console.warn("Redis rate limit unavailable");
      return { allowed: false, limit, remaining: 0, resetSeconds };
    }
  }

  if (process.env.NODE_ENV === "production") {
    return { allowed: false, limit, remaining: 0, resetSeconds };
  }
  if (buckets.size > 10000) buckets.clear();
  const next = (buckets.get(key) || []).filter((t) => now - t < windowMs);
  if (next.length >= limit) {
    buckets.set(key, next);
    return { allowed: false, limit, remaining: 0, resetSeconds };
  }
  next.push(now);
  buckets.set(key, next);
  return { allowed: true, limit, remaining: Math.max(0, limit - next.length), resetSeconds };
}

/**
 * Atomic Redis sliding window. Production fails closed when unavailable.
 * Development-only memory fallback is not a distributed spend protection.
 */
export async function rateLimit(key: string, limit: number, windowMs: number): Promise<boolean> {
  if (!redis && process.env.NODE_ENV === "production") return false;
  const res = await checkRateLimit(key, limit, windowMs);
  return res.allowed;
}
