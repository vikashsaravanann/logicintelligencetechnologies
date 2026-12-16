import { NextResponse } from "next/server";
import { checkRateLimit, clientIp, rateLimitHeaders } from "@/lib/ai/rate-limit";

/**
 * Per-IP rate limit for public routes. Returns a 429 response (with Retry-After
 * and X-RateLimit-* headers) when the caller is over the limit, or null to continue.
 * Uses the shared Redis sliding window, which fails closed in production if Redis is unreachable.
 */
export async function limitByIp(
  req: Request,
  bucket: string,
  limit: number,
  windowMs = 60_000,
): Promise<NextResponse | null> {
  const status = await checkRateLimit(`rl:${bucket}:${clientIp(req)}`, limit, windowMs);
  if (status.allowed) return null;
  return NextResponse.json(
    { error: "Too many requests. Please wait a minute and try again." },
    { status: 429, headers: rateLimitHeaders(status) },
  );
}

/** Per-authenticated-user rate limit returning 429 with Retry-After and X-RateLimit-* headers. */
export async function limitByUser(
  userId: string,
  bucket: string,
  limit: number,
  windowMs = 60_000,
): Promise<NextResponse | null> {
  const status = await checkRateLimit(`rl:${bucket}:u:${userId}`, limit, windowMs);
  if (status.allowed) return null;
  return NextResponse.json(
    { error: "Too many requests. Please wait a moment and try again." },
    { status: 429, headers: rateLimitHeaders(status) },
  );
}
