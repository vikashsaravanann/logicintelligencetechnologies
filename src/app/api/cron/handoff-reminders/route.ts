import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { runHandoffReminders } from "@/lib/omnichannel/channels";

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

/** Reminds the founder about unanswered "talk to a person" requests and hands chats back to the AI at 24 h. */
export async function GET(request: Request) {
  if (!authorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const result = await runHandoffReminders();
  return NextResponse.json({ ok: true, ...result }, { headers: { "Cache-Control": "no-store" } });
}
