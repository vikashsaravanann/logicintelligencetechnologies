import { NextResponse } from "next/server";
import { z } from "zod";
import { db, getSignedInUser } from "@/lib/logic/server";
import { deleteChats } from "@/lib/logic/delete-chats";
import { limitByUser } from "@/lib/security/rate-limit-response";
import { must } from "@/lib/supabase/read";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };
const Id = z.string().uuid();

async function owned(userId: string, id: string) {
  return must(db.from("logic_conversations").select("id, title, updated_at, project_id").eq("id", id).eq("user_id", userId).maybeSingle());
}

export async function GET(_req: Request, { params }: Ctx) {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const limited = await limitByUser(user.id, "logic:convo", 90);
  if (limited) return limited;
  const { id } = await params;
  if (!Id.safeParse(id).success) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const convo = await owned(user.id, id).catch(() => undefined);
  if (convo === undefined) return NextResponse.json({ error: "Could not load this chat" }, { status: 503 });
  if (!convo) return NextResponse.json({ error: "Not found" }, { status: 404 });
  // Newest 400, shown oldest first, so a very long chat never loses its latest messages.
  const { data, error } = await db.from("logic_messages").select("id, role, content, model, feedback, created_at, sources, trace, attachments").eq("conversation_id", id).order("created_at", { ascending: false }).limit(400);
  if (error) return NextResponse.json({ error: "Could not load this chat" }, { status: 500 });
  return NextResponse.json({ conversation: convo, messages: (data ?? []).reverse() }, { headers: { "Cache-Control": "private, no-store" } });
}

const Patch = z.object({ title: z.string().trim().min(1).max(120).optional(), archived: z.boolean().optional(), project_id: z.string().uuid().nullable().optional() });

export async function PATCH(request: Request, { params }: Ctx) {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const { id } = await params;
  const body = Patch.safeParse(await request.json().catch(() => null));
  if (!Id.safeParse(id).success || !body.success) return NextResponse.json({ error: "Invalid request" }, { status: 422 });
  const convo = await owned(user.id, id).catch(() => undefined);
  if (convo === undefined) return NextResponse.json({ error: "Could not save this change" }, { status: 503 });
  if (!convo) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (body.data.project_id) {
    const { data: project } = await db.from("logic_projects").select("id").eq("id", body.data.project_id).eq("user_id", user.id).maybeSingle();
    if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }
  const { error } = await db.from("logic_conversations").update(body.data).eq("id", id).eq("user_id", user.id);
  if (error) return NextResponse.json({ error: "Could not save this change" }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const { id } = await params;
  if (!Id.safeParse(id).success) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!(await deleteChats(user.id, id))) return NextResponse.json({ error: "Could not delete this chat" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
