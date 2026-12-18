import { NextResponse } from "next/server";
import { z } from "zod";
import { notifyConversationReplyReady } from "@/lib/notifications/response-ready";
import { withQStashSignature } from "@/lib/qstash/client";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Payload = z.object({
  userId: z.string().uuid(),
  conversationId: z.string().uuid(),
  completionId: z.string().uuid(),
});

async function handle(request: Request): Promise<Response> {
  const parsed = Payload.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid response-ready payload" }, { status: 400 });
  const { data, error } = await supabaseAdmin.auth.admin.getUserById(parsed.data.userId);
  if (error) return NextResponse.json({ error: "Could not resolve notification recipient" }, { status: 503 });
  if (!data.user) return NextResponse.json({ ok: true, skipped: true });

  const result = await notifyConversationReplyReady({
    ...parsed.data,
    email: data.user.email ?? null,
  });
  if (result === "unknown") {
    return NextResponse.json({ error: "Conversation presence is temporarily unavailable" }, { status: 503 });
  }
  return NextResponse.json({ ok: true, result });
}

export const POST = withQStashSignature("/api/jobs/response-ready", handle);
