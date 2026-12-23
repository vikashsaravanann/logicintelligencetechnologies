import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { getGoogleHealth } from "@/lib/google/health";
import { ensureIceBreakers, getInstagramHealth } from "@/lib/omnichannel/instagram-health";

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

/**
 * Daily connection check: Google (Search Console, Calendar/Meet, Drive) and Instagram Direct. 503 when any is not OK.
 * Also keeps the Instagram ice breakers set (writes only when they differ); that result is reported but does not fail the check.
 */
export async function GET(request: Request) {
  if (!authorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const [health, instagram] = await Promise.all([getGoogleHealth(), getInstagramHealth()]);
  const ok = [health.searchConsole, health.calendarMeet, health.drive, instagram].every((s) => s.state === "OK");
  const iceBreakers = instagram.state === "OK" ? await ensureIceBreakers() : { state: "NOT_CONNECTED" as const };
  return NextResponse.json({ ok, ...health, instagram, iceBreakers }, { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
