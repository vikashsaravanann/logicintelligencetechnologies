import { Redis } from '@upstash/redis';

export const REDIS_OPERATION_TIMEOUT_MS = 1_500;

export async function withRedisTimeout<T>(
  operation: Promise<T>,
  timeoutMs = REDIS_OPERATION_TIMEOUT_MS,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('Redis operation timed out')), timeoutMs);
  });
  return Promise.race([operation, timeout]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

/**
 * Upstash REST credentials. Support the standard Upstash and Vercel KV names,
 * plus the KA-prefixed names already configured by this project's integration.
 */
export function redisCredentials(): { url: string; token: string } | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL ||
    process.env.KV_REST_API_URL ||
    process.env.KA_KV_REST_API_URL;
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN ||
    process.env.KA_KV_REST_API_TOKEN;
  if (!url || !token) return null;
  if (url.includes("[SENSITIVE]") || token.includes("[SENSITIVE]")) return null;

  const trimmedUrl = url.trim();
  // Upstash REST client requires an https:// endpoint
  if (!trimmedUrl.startsWith('https://')) {
    // If protocol was omitted, try prefixing https://
    if (!trimmedUrl.includes('://')) {
      return { url: `https://${trimmedUrl}`, token: token.trim() };
    }
    // TCP Redis URLs (redis://, rediss://) or plain http in production are invalid for Upstash REST
    if (trimmedUrl.startsWith('http://') && process.env.NODE_ENV !== 'production') {
      return { url: trimmedUrl, token: token.trim() };
    }
    return null;
  }

  return { url: trimmedUrl, token: token.trim() };
}

function initRedis(): Redis | null {
  try {
    const credentials = redisCredentials();
    return credentials ? new Redis(credentials) : null;
  } catch {
    console.warn('[Upstash Redis] Client initialization failed');
    return null;
  }
}

// Only initialize if the URL and token are present and valid, otherwise fallback gracefully
export const redis = initRedis();

