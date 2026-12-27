import { NextResponse } from "next/server";
import { z } from "zod";
import { askForStars, sendOrder } from "@/lib/orders/service";
import { withQStashSignature } from "@/lib/qstash/client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const Payload = z.object({ id: z.string().uuid(), step: z.enum(["send", "stars"]).default("send") });

/** Ten minutes after a "yes": the quotation goes out, unless the founder has stopped it. One day after the payment: how was it? */
async function handle(request: Request): Promise<Response> {
  const parsed = Payload.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid order job" }, { status: 400 });
  const result = parsed.data.step === "stars" ? await askForStars(parsed.data.id) : await sendOrder(parsed.data.id, "timer");
  return NextResponse.json({ ok: true, result });
}

export const POST = withQStashSignature("/api/jobs/order", handle);
