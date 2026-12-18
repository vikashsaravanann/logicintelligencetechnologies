import { NextResponse } from "next/server";
import { z } from "zod";
import { withQStashSignature } from "@/lib/qstash/client";
import { processQuotaResetReminder } from "@/lib/notifications/quota-reminders";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Payload = z.object({
  userId: z.string().uuid(),
  resetsAt: z.string().datetime(),
});

async function handle(request: Request): Promise<Response> {
  const parsed = Payload.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid quota-reminder job payload" }, { status: 400 });

  const result = await processQuotaResetReminder(parsed.data);
  if (result === "not_due") {
    return NextResponse.json({ error: "Quota reset time has not arrived" }, { status: 503 });
  }
  return NextResponse.json({ ok: true, result });
}

export const POST = withQStashSignature("/api/jobs/limit-reset-notify", handle);
