import { redis, withRedisTimeout } from "@/lib/ai/redis";

const PREFIX = "lit:cache:v1:";

function cacheKey(key: string): string {
  if (!/^[a-zA-Z0-9:_-]{1,180}$/.test(key)) throw new Error("Invalid Redis cache key");
  return `${PREFIX}${key}`;
}

function reportCacheFailure(operation: "read" | "write" | "invalidate"): void {
  void import("@sentry/nextjs")
    .then(({ captureMessage }) =>
      captureMessage("Redis read-through cache operation failed", {
        level: "warning",
        tags: { feature: "redis-cache", operation },
      }),
    )
    .catch(() => undefined);
}

export async function getRedisCache<T>(key: string): Promise<T | null> {
  if (!redis) return null;
  try {
    return (await withRedisTimeout(redis.get<T>(cacheKey(key)))) ?? null;
  } catch {
    reportCacheFailure("read");
    return null;
  }
}

export async function setRedisCache<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
  if (!redis) return;
  if (!Number.isInteger(ttlSeconds) || ttlSeconds < 1) throw new Error("Redis cache TTL must be positive seconds");
  try {
    await withRedisTimeout(redis.set(cacheKey(key), value, { ex: ttlSeconds }));
  } catch {
    reportCacheFailure("write");
  }
}

export async function invalidateRedisCache(keys: readonly string[]): Promise<void> {
  if (!redis || keys.length === 0) return;
  try {
    await withRedisTimeout(redis.del(...keys.map(cacheKey)));
  } catch {
    reportCacheFailure("invalidate");
  }
}
