import { NextResponse } from "next/server";
import { z } from "zod";
import { getSignedInUser } from "@/lib/logic/server";
import { updateConversationPresence } from "@/lib/notifications/conversation-presence";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PresencePayload = z.object({
  conversationId: z.string().uuid(),
  clientId: z.string().uuid(),
  active: z.boolean(),
});

export async function POST(request: Request) {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const parsed = PresencePayload.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid chat presence payload" }, { status: 422 });

  const updated = await updateConversationPresence({
    userId: user.id,
    ...parsed.data,
  }).catch(() => false);
  if (!updated) return NextResponse.json({ error: "Presence service unavailable" }, { status: 503 });
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "private, no-store" } });
}
