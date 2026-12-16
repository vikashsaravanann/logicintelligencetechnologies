import "server-only";
import { revalidatePath, revalidateTag } from "next/cache";
import { redis } from "@/lib/ai/redis";

/**
 * Multi-layer read-through cache backed by Upstash Redis for read-heavy public
 * catalog, pricing, and blog payloads, paired with Next.js cache invalidation.
 */
export async function cachedJson<T>(
  key: string,
  ttlSeconds: number,
  loader: () => Promise<T>,
): Promise<T> {
  if (redis) {
    try {
      const hit = await redis.get<T>(`cache:${key}`);
      if (hit !== null && hit !== undefined) return hit;
    } catch {
      /* fall through to loader */
    }
  }
  const value = await loader();
  if (redis) {
    try {
      await redis.set(`cache:${key}`, value, { ex: ttlSeconds });
    } catch {
      /* best-effort */
    }
  }
  return value;
}

export async function invalidatePublicCache(opts: { tags?: string[]; paths?: string[]; redisKeys?: string[] }): Promise<void> {
  for (const tag of opts.tags ?? []) {
    try {
      revalidateTag(tag, "max");
    } catch {
      /* ignore outside request context */
    }
  }
  for (const path of opts.paths ?? []) {
    try {
      revalidatePath(path);
    } catch {
      /* ignore outside request context */
    }
  }
  if (redis && opts.redisKeys?.length) {
    try {
      await redis.del(...opts.redisKeys.map((k) => `cache:${k}`));
    } catch {
      /* ignore */
    }
  }
}
