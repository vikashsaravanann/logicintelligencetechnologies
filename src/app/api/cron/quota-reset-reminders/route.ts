import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { processDueQuotaResetReminders } from "@/lib/notifications/quota-reminders";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function timingEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  try {
    return crypto.timingSafeEqual(left, right);
  } catch {
    return false;
  }
}

export async function GET(request: Request) {
  const secrets = [process.env.CRON_SECRET, process.env.OUTBOX_DRAIN_SECRET].filter(
    (s): s is string => Boolean(s && s.length >= 16),
  );
  const auth = request.headers.get("authorization") ?? "";
  if (!secrets.length || !secrets.some((s) => timingEqual(auth, `Bearer ${s}`))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const processed = await processDueQuotaResetReminders();
  return NextResponse.json({ ok: true, processed });
}
