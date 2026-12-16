import { NextResponse } from "next/server";
import { z } from "zod";
import { db, getSignedInUser } from "@/lib/logic/server";
import { limitByUser } from "@/lib/security/rate-limit-response";

const Body = z.object({ value: z.union([z.literal(1), z.literal(-1), z.null()]) });

/** Thumbs up / down on one of the user's own Logic Super Intelligence replies. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const limited = await limitByUser(user.id, "logic:feedback", 40);
  if (limited) return limited;
  const { id } = await params;
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!z.string().uuid().safeParse(id).success || !body.success) return NextResponse.json({ error: "Invalid request" }, { status: 422 });
  const { error } = await db.from("logic_messages").update({ feedback: body.data.value }).eq("id", id).eq("user_id", user.id).eq("role", "assistant");
  if (error) return NextResponse.json({ error: "Could not save" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
