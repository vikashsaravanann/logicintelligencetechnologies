import { NextResponse } from "next/server";
import { clientIp, rateLimit } from "@/lib/ai/rate-limit";

/**
 * Per-IP rate limit for public routes. Returns a 429 response (with Retry-After)
 * when the caller is over the limit, or null to continue. Uses the shared Redis
 * sliding window, which blocks requests in production if Redis is unreachable.
 */
export async function limitByIp(
  req: Request,
  bucket: string,
  limit: number,
  windowMs = 60_000,
): Promise<NextResponse | null> {
  const allowed = await rateLimit(`rl:${bucket}:${clientIp(req)}`, limit, windowMs);
  if (allowed) return null;
  return NextResponse.json(
    { error: "Too many requests. Please wait a minute and try again." },
    { status: 429, headers: { "Retry-After": String(Math.ceil(windowMs / 1000)) } },
  );
}
