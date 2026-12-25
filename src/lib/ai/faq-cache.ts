/**
 * Strict Non-Personal Exact-Match Public FAQ Redis Cache.
 *
 * Hard Safety Rule: Cache ONLY static, public, non-date-sensitive LIT FAQ/service
 * replies (`isCacheablePublicFaq`). NEVER cache responses when:
 * - user account/order/project data is involved
 * - Personal Intelligence / LangMem memory context was injected
 * - attachments/images are present
 * - current time / live news / prices / weather were requested
 */

import { createHash } from "node:crypto";
import { redis } from "@/lib/ai/redis";
import { getRedisCache, setRedisCache } from "@/lib/redis/cache";

export type CachedFaqPayload = {
  text: string;
  model: string;
  sources: Array<{ label: string; snippet: string }>;
  cachedAt: string;
};

const FAQ_CACHE_TTL_SEC = 60 * 30; // 30 minutes
const STATS_PREFIX = "lit:faq_cache:stats";

const TIME_OR_PERSONAL_RE =
  /\b(today|now|current|latest|weather|news|score|stock|nifty|sensex|price of gold|my|mine|i have|account|order|ticket|invoice|project|remember)\b/i;

export function isCacheablePublicFaq(opts: {
  message: string;
  modelId: string;
  mode: string;
  hasAttachments: boolean;
  asksAccount: boolean;
  needsLiveWeb: boolean;
  hasProject: boolean;
  hasAssistant: boolean;
  historyLen: number;
  /** The prompt holds the person's name, role, instructions or memories: never share that answer. */
  personalised: boolean;
}): boolean {
  if (opts.personalised) return false;
  if (opts.hasAttachments || opts.asksAccount || opts.needsLiveWeb || opts.hasProject || opts.hasAssistant) return false;
  if (opts.mode !== "default" || opts.historyLen > 0) return false;
  const q = opts.message.trim();
  if (q.length < 8 || q.length > 180) return false;
  if (TIME_OR_PERSONAL_RE.test(q)) return false;
  return /\b(logic intelligence|lit|service|services|pack|packs|package|packages|consultation|49|udyam|csc|groundline|logic voice|campus drivers|health care|contact|whatsapp|price|pricing|cost|gst|maintenance)\b/i.test(q);
}

export function faqCacheKey(modelId: string, language: string, query: string): string {
  const norm = query.toLowerCase().replace(/\s+/g, " ").trim();
  const digest = createHash("sha256").update(`${modelId}:${language}:${norm}`).digest("hex").slice(0, 24);
  return `faq2:${modelId}:${digest}`;
}

export async function getPublicFaqCache(modelId: string, language: string, query: string): Promise<CachedFaqPayload | null> {
  if (!redis) return null;
  try {
    const raw = await getRedisCache<CachedFaqPayload>(faqCacheKey(modelId, language, query));
    if (raw?.text) {
      await redis.hincrby(STATS_PREFIX, "hits", 1).catch(() => undefined);
      return raw;
    }
    await redis.hincrby(STATS_PREFIX, "misses", 1).catch(() => undefined);
    return null;
  } catch {
    return null;
  }
}

export async function setPublicFaqCache(modelId: string, language: string, query: string, payload: CachedFaqPayload): Promise<void> {
  if (!redis) return;
  await setRedisCache(faqCacheKey(modelId, language, query), payload, FAQ_CACHE_TTL_SEC);
}
