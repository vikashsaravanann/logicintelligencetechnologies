import { NextResponse } from "next/server";
import { z } from "zod";
import { db, getSignedInUser } from "@/lib/logic/server";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "private, no-store" };
const Id = z.string().uuid();
const Patch = z
  .object({ name: z.string().trim().min(1).max(80), description: z.string().trim().max(300), instructions: z.string().trim().max(2000) })
  .partial()
  .strict();

type Ctx = { params: Promise<{ id: string }> };

/** One project and its chats. */
export async function GET(_request: Request, { params }: Ctx) {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const id = Id.safeParse((await params).id);
  if (!id.success) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const [{ data: project }, { data: chats }] = await Promise.all([
    db.from("logic_projects").select("id, name, description, instructions, updated_at").eq("id", id.data).eq("user_id", user.id).maybeSingle(),
    db.from("logic_conversations").select("id, title, updated_at").eq("user_id", user.id).eq("project_id", id.data).eq("archived", false).order("updated_at", { ascending: false }).limit(200),
  ]);
  if (!project) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ project, conversations: chats ?? [] }, { headers: noStore });
}

/** Rename a project or change its description or instructions. */
export async function PATCH(request: Request, { params }: Ctx) {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const id = Id.safeParse((await params).id);
  const parsed = Patch.safeParse(await request.json().catch(() => null));
  if (!id.success || !parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 422 });
  const { data, error } = await db
    .from("logic_projects")
    .update({ ...parsed.data, updated_at: new Date().toISOString() })
    .eq("id", id.data)
    .eq("user_id", user.id)
    .select("id, name, description, instructions, updated_at")
    .maybeSingle();
  if (error) return NextResponse.json({ error: "Could not save the project" }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ project: data }, { headers: noStore });
}

/** Delete a project. Its chats are kept and move back to Recents. */
export async function DELETE(_request: Request, { params }: Ctx) {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const id = Id.safeParse((await params).id);
  if (!id.success) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const { error } = await db.from("logic_projects").delete().eq("id", id.data).eq("user_id", user.id);
  if (error) return NextResponse.json({ error: "Could not delete the project" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
