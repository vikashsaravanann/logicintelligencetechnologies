import { NextResponse } from "next/server";
import { db, getSignedInUser } from "@/lib/logic/server";
import { limitByUser } from "@/lib/security/rate-limit-response";

export const dynamic = "force-dynamic";

/** The signed-in user's conversations, newest first. Optional ?q= title search. */
export async function GET(request: Request) {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const limited = await limitByUser(user.id, "logic:convos", 90);
  if (limited) return limited;
  const q = new URL(request.url).searchParams.get("q")?.trim().slice(0, 80) ?? "";
  let query = db.from("logic_conversations").select("id, title, updated_at, project_id").eq("user_id", user.id).eq("archived", false).order("updated_at", { ascending: false }).limit(100);
  if (q) query = query.ilike("title", `%${q.replace(/[\\%_]/g, (c: string) => `\\${c}`)}%`);
  const { data, error } = await query;
  if (error) return NextResponse.json({ error: "Could not load chats" }, { status: 500 });
  return NextResponse.json({ conversations: data ?? [] }, { headers: { "Cache-Control": "private, no-store" } });
}

/** Delete every conversation (Settings › Privacy). */
export async function DELETE() {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const { error } = await db.from("logic_conversations").delete().eq("user_id", user.id);
  if (error) return NextResponse.json({ error: "Could not delete chats" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
