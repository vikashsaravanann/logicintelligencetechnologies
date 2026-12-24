import { redis, withRedisTimeout } from './redis';

const buckets = new Map<string, number[]>();

export function clientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "";
  return fwd.split(",")[0]?.trim() || "unknown";
}

export type RateLimitStatus = {
  allowed: boolean;
  /** This account has no per-minute limit, so the numbers below mean nothing. */
  unlimited?: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  resetSeconds: number;
};

export function rateLimitHeaders(status: RateLimitStatus): Record<string, string> {
  if (status.unlimited) return {};
  const headers: Record<string, string> = {
    "X-RateLimit-Limit": String(status.limit),
    "X-RateLimit-Remaining": String(Math.max(0, status.remaining)),
    "X-RateLimit-Reset": String(Math.ceil(status.resetAt / 1000)),
  };
  if (!status.allowed) {
    headers["Retry-After"] = String(Math.max(1, status.resetSeconds));
  }
  return headers;
}

/** The per-minute check for one person. An account without limits is never counted or stopped. */
export async function checkPersonRateLimit(unlimited: boolean, key: string, limit: number, windowMs: number): Promise<RateLimitStatus> {
  if (unlimited) return { allowed: true, unlimited: true, limit: 0, remaining: 0, resetAt: Date.now(), resetSeconds: 0 };
  return checkRateLimit(key, limit, windowMs);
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
      const res = await withRedisTimeout(redis.eval(`
        local now = tonumber(ARGV[1])
        local window = tonumber(ARGV[2])
        local limit = tonumber(ARGV[3])
        redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', now - window)
        local count = redis.call('ZCARD', KEYS[1])
        local first = redis.call('ZRANGE', KEYS[1], 0, 0, 'WITHSCORES')
        local resetAt = now + window
        if #first > 1 then resetAt = tonumber(first[2]) + window end
        if count >= limit then return {0, 0, resetAt} end
        redis.call('ZADD', KEYS[1], now, ARGV[4])
        redis.call('PEXPIRE', KEYS[1], window)
        return {1, limit - (count + 1), resetAt}
      `, [key], [now, windowMs, limit, crypto.randomUUID()]));
      if (Array.isArray(res)) {
        const resetAt = Number(res[2] ?? now + windowMs);
        return {
          allowed: Number(res[0]) === 1,
          limit,
          remaining: Math.max(0, Number(res[1] ?? 0)),
          resetAt,
          resetSeconds: Math.max(1, Math.ceil((resetAt - now) / 1000)),
        };
      }
      return { allowed: false, limit, remaining: 0, resetAt: now + windowMs, resetSeconds };
    } catch {
      console.warn("Redis rate limit unavailable");
      return { allowed: false, limit, remaining: 0, resetAt: now + windowMs, resetSeconds };
    }
  }

  if (process.env.NODE_ENV === "production") {
    return { allowed: false, limit, remaining: 0, resetAt: now + windowMs, resetSeconds };
  }
  if (buckets.size > 10000) buckets.clear();
  const next = (buckets.get(key) || []).filter((t) => now - t < windowMs);
  const resetAt = (next[0] ?? now) + windowMs;
  if (next.length >= limit) {
    buckets.set(key, next);
    return { allowed: false, limit, remaining: 0, resetAt, resetSeconds: Math.max(1, Math.ceil((resetAt - now) / 1000)) };
  }
  next.push(now);
  buckets.set(key, next);
  return { allowed: true, limit, remaining: Math.max(0, limit - next.length), resetAt, resetSeconds: Math.max(1, Math.ceil((resetAt - now) / 1000)) };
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
