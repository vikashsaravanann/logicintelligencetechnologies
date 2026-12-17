import { NextResponse } from "next/server";
import { withQStashSignature } from "@/lib/qstash/client";
import { GET as drainEmailOutbox } from "@/app/api/cron/email-outbox/route";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function handle(request: Request): Promise<Response> {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || typeof (body as { outboxId?: unknown }).outboxId !== "string") {
    return NextResponse.json({ error: "Invalid outbox job payload" }, { status: 400 });
  }

  const secret = process.env.CRON_SECRET || process.env.OUTBOX_DRAIN_SECRET;
  if (!secret) return NextResponse.json({ error: "Outbox worker is not configured" }, { status: 503 });
  const internalRequest = new Request(new URL("/api/cron/email-outbox", request.url), {
    method: "GET",
    headers: { authorization: `Bearer ${secret}` },
  });
  return drainEmailOutbox(internalRequest);
}

export const POST = withQStashSignature("/api/jobs/email-outbox", handle);
