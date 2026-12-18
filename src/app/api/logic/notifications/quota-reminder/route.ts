import { NextResponse } from "next/server";
import { z } from "zod";
import { db, getSignedInUser } from "@/lib/logic/server";
import { rateLimit } from "@/lib/ai/rate-limit";
import { isQStashPublishConfigured, publishJsonJob } from "@/lib/qstash/client";

export const runtime = "nodejs";
const noStore = { "Cache-Control": "private, no-store" };

const BodySchema = z.object({
  resetsAt: z.string().trim().min(10).max(64).optional().nullable(),
});

export async function POST(request: Request) {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  if (!(await rateLimit(`quota:rem:${user.id}`, 20, 60_000))) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const parsed = BodySchema.safeParse(await request.json().catch(() => ({})));
  const fallback = new Date(Date.now() + 5 * 3600_000).toISOString();
  const rawResets = parsed.success && parsed.data.resetsAt ? parsed.data.resetsAt : fallback;
  const resetDate = new Date(rawResets);
  const resetsIso = Number.isNaN(resetDate.getTime()) ? fallback : resetDate.toISOString();

  const { error } = await db
    .from("quota_reset_reminders")
    .upsert(
      { user_id: user.id, resets_at: resetsIso, sent_at: null },
      { onConflict: "user_id,resets_at" },
    );
  if (error) return NextResponse.json({ error: "Could not save quota reminder" }, { status: 500 });

  if (isQStashPublishConfigured()) {
    try {
      await publishJsonJob(
        "/api/jobs/limit-reset-notify",
        { userId: user.id, resetsAt: resetsIso },
        { notBefore: Math.max(Date.now(), resetDate.getTime()) },
      );
    } catch {
      console.error("[quota-reminder] QStash scheduling failed");
    }
  }

  return NextResponse.json(
    { ok: true, resetsAt: resetsIso, scheduled: isQStashPublishConfigured() },
    { headers: noStore },
  );
}
