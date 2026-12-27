import { NextResponse } from "next/server";
import { rateLimit } from "@/lib/ai/rate-limit";
import { requireCapabilityApi } from "@/lib/auth/session";
import { processInboxAutoReplies } from "@/lib/email/inbox-autoreply";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Reads the mailbox now, so that answers stand in the leads sheet as soon as somebody opens it. The timed job does the same during the day. */
export async function POST(request: Request) {
  const auth = await requireCapabilityApi(request, "outreach.manage");
  if (!auth.ok) return NextResponse.json({ ok: false, error: auth.message }, { status: auth.status });
  // Two open windows do not read the mailbox twice.
  if (!(await rateLimit("leads-sheet-refresh", 1, 4 * 60_000))) return NextResponse.json({ ok: true, fresh: true });
  const result = await processInboxAutoReplies();
  if (result.error) return NextResponse.json({ ok: false, error: "The mailbox could not be read." }, { status: 502 });
  return NextResponse.json({ ok: true, checked: result.checked });
}
