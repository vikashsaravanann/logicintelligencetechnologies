import { NextResponse } from "next/server";
import { z } from "zod";
import { notifyFounder } from "@/lib/omnichannel/founder";
import { indiaToday } from "@/lib/leads-sheet/logic";
import { dailyReport } from "@/lib/orders/report";
import { withQStashSignature } from "@/lib/qstash/client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const Payload = z.object({ when: z.enum(["morning", "evening"]) });

/** 9:00 and 20:00: the founder's day on WhatsApp. When WhatsApp is not possible, it comes by email. */
async function handle(request: Request): Promise<Response> {
  const parsed = Payload.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid report job" }, { status: 400 });
  const { title, lines } = await dailyReport(parsed.data.when);
  await notifyFounder({ kind: "order", title, lines }, `report:${parsed.data.when}:${indiaToday()}`);
  return NextResponse.json({ ok: true });
}

export const POST = withQStashSignature("/api/jobs/founder-report", handle);
