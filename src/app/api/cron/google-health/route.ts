import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { getGoogleHealth } from "@/lib/google/health";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function timingEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function authorized(request: Request): boolean {
  const secrets = [process.env.CRON_SECRET, process.env.OUTBOX_DRAIN_SECRET].filter((s): s is string => Boolean(s && s.length >= 16));
  const auth = request.headers.get("authorization") ?? "";
  return secrets.length > 0 && secrets.some((s) => timingEqual(auth, `Bearer ${s}`));
}

/** Read-only Google check (Search Console, Calendar/Meet, Drive). 503 when any service is not OK. */
export async function GET(request: Request) {
  if (!authorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const health = await getGoogleHealth();
  const ok = [health.searchConsole, health.calendarMeet, health.drive].every((s) => s.state === "OK");
  return NextResponse.json({ ok, ...health }, { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
