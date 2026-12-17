import { NextResponse } from "next/server";
import { redis } from "@/lib/ai/redis";
import { withRedisTimeout } from "@/lib/ai/redis";
import { isSmtpConfigured } from "@/lib/email/smtp";
import { checkDatabase } from "@/lib/status/live-checks";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

async function checkRedis(): Promise<"ok" | "degraded" | "not_configured"> {
  if (!redis) return "not_configured";
  try {
    await withRedisTimeout(redis.ping());
    return "ok";
  } catch {
    return "degraded";
  }
}

export async function GET() {
  const [database, redisStatus] = await Promise.all([checkDatabase(), checkRedis()]);
  const dbHealthy = database.state !== "FAIL";
  const services = {
    database: dbHealthy ? "ok" : "degraded",
    redis: redisStatus,
    email: isSmtpConfigured() ? "configured" : "not_configured",
  };
  return NextResponse.json(
    {
      status: dbHealthy ? "ok" : "unhealthy",
      timestamp: new Date().toISOString(),
      services,
    },
    { status: dbHealthy ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
