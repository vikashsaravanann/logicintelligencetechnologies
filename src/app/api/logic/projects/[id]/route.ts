import { NextResponse } from "next/server";
import { z } from "zod";
import { ATTACH } from "@/config/logic-attachments";
import { db, getSignedInUser } from "@/lib/logic/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "private, no-store" };
const Id = z.string().uuid();
const storage = supabaseAdmin.storage.from(ATTACH.bucket);

const Patch = z
  .object({
    name: z.string().trim().min(1).max(80),
    description: z.string().trim().max(300),
    instructions: z.string().trim().max(2000),
    icon: z.string().trim().min(1).max(24),
    color: z.string().trim().min(1).max(24),
    memory_enabled: z.boolean(),
  })
  .partial()
  .strict();

type Ctx = { params: Promise<{ id: string }> };

/** One project with its chats, knowledge files, and cross-chat memory snapshot. */
export async function GET(_request: Request, { params }: Ctx) {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const id = Id.safeParse((await params).id);
  if (!id.success) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const [{ data: project, error: projectError }, { data: chats, error: chatsError }, { data: files, error: filesError }] = await Promise.all([
    db
      .from("logic_projects")
      .select("id, name, description, instructions, icon, color, memory_enabled, updated_at")
      .eq("id", id.data)
      .eq("user_id", user.id)
      .maybeSingle(),
    db
      .from("logic_conversations")
      .select("id, title, project_summary, project_memory_facts, updated_at")
      .eq("user_id", user.id)
      .eq("project_id", id.data)
      .eq("archived", false)
      .order("updated_at", { ascending: false })
      .limit(200),
    db
      .from("logic_project_files")
      .select("id, file_name, mime_type, size_bytes, summary, created_at")
      .eq("project_id", id.data)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  if (projectError || chatsError || filesError) return NextResponse.json({ error: "Could not load this project" }, { status: 503 });
  if (!project) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const chatRows = (chats ?? []) as Array<{
    id: string;
    title: string;
    project_summary?: string | null;
    project_memory_facts?: string[] | null;
    updated_at: string;
  }>;

  const memoryHighlights: string[] = [];
  for (const c of chatRows) {
    const facts = Array.isArray(c.project_memory_facts) ? c.project_memory_facts : [];
    for (const f of facts) {
      if (!memoryHighlights.includes(f)) memoryHighlights.push(f);
      if (memoryHighlights.length >= 10) break;
    }
    if (memoryHighlights.length >= 10) break;
  }

  return NextResponse.json(
    {
      project,
      conversations: chatRows,
      files: files ?? [],
      memoryHighlights,
    },
    { headers: noStore },
  );
}

/** Rename a project or update description, instructions, appearance, or cross-chat memory toggle. */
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
    .select("id, name, description, instructions, icon, color, memory_enabled, updated_at")
    .maybeSingle();

  if (error) return NextResponse.json({ error: "Could not save the project" }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ project: data }, { headers: noStore });
}

/** Delete a project and its knowledge files (chats remain safely in Recents). */
export async function DELETE(_request: Request, { params }: Ctx) {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const id = Id.safeParse((await params).id);
  if (!id.success) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { data: projectFiles } = await db
    .from("logic_project_files")
    .select("storage_path")
    .eq("project_id", id.data)
    .eq("user_id", user.id);

  const { error } = await db.from("logic_projects").delete().eq("id", id.data).eq("user_id", user.id);
  if (error) return NextResponse.json({ error: "Could not delete the project" }, { status: 500 });

  const paths = ((projectFiles ?? []) as Array<{ storage_path?: string }>)
    .map((f) => f.storage_path)
    .filter((p): p is string => Boolean(p));
  if (paths.length) await storage.remove(paths).catch(() => undefined);

  return NextResponse.json({ ok: true }, { headers: noStore });
}
