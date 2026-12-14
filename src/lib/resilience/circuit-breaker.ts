import { redis } from "@/lib/ai/redis";

/**
 * Small shared circuit breaker (closed → open → half-open) backed by Redis so all
 * serverless instances agree. After `threshold` failures inside `windowSec`, the
 * circuit opens for `openSec`: callers skip the dependency and use their fallback
 * immediately instead of waiting on a timeout. When the open period ends, the next
 * call is a trial (half-open); a success closes the circuit, a failure re-opens it.
 *
 * If Redis is unavailable the breaker stays closed: it never blocks a call by itself.
 */
type BreakerOptions = { threshold?: number; windowSec?: number; openSec?: number };

const memory = new Map<string, { failures: number[]; openUntil: number }>();

export function createBreaker(name: string, { threshold = 5, windowSec = 60, openSec = 30 }: BreakerOptions = {}) {
  const failKey = `cb:${name}:fails`;
  const openKey = `cb:${name}:open`;

  async function isOpen(): Promise<boolean> {
    if (redis) {
      try {
        return Boolean(await redis.get(openKey));
      } catch {
        return false;
      }
    }
    return (memory.get(name)?.openUntil ?? 0) > Date.now();
  }

  async function recordSuccess(): Promise<void> {
    if (redis) {
      try {
        await redis.del(failKey);
      } catch {
        /* breaker state is best effort */
      }
      return;
    }
    memory.delete(name);
  }

  async function recordFailure(): Promise<void> {
    if (redis) {
      try {
        const count = await redis.incr(failKey);
        if (count === 1) await redis.expire(failKey, windowSec);
        if (count >= threshold) await redis.set(openKey, "1", { ex: openSec });
      } catch {
        /* best effort */
      }
      return;
    }
    const now = Date.now();
    const entry = memory.get(name) ?? { failures: [], openUntil: 0 };
    entry.failures = entry.failures.filter((t) => now - t < windowSec * 1000).concat(now);
    if (entry.failures.length >= threshold) entry.openUntil = now + openSec * 1000;
    memory.set(name, entry);
  }

  return { isOpen, recordSuccess, recordFailure };
}
