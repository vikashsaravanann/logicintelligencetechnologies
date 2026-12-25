import { NextResponse } from "next/server";
import { z } from "zod";
import { db, getSignedInUser } from "@/lib/logic/server";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "private, no-store" };

export const ProjectInput = z.object({
  name: z.string().trim().min(1, "Give the project a name").max(80),
  description: z.string().trim().max(300).default(""),
  instructions: z.string().trim().max(2000).default(""),
  icon: z.string().trim().min(1).max(24).default("folder"),
  color: z.string().trim().min(1).max(24).default("sky"),
  memory_enabled: z.boolean().default(true),
});

/** The signed-in user's projects with nested chats and file counts for Sidebar + Projects view. */
export async function GET() {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const [{ data: projects, error }, { data: chats, error: chatsError }, { data: files, error: filesError }] = await Promise.all([
    db
      .from("logic_projects")
      .select("id, name, description, instructions, icon, color, memory_enabled, updated_at")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(100),
    db
      .from("logic_conversations")
      .select("id, title, project_id, updated_at")
      .eq("user_id", user.id)
      .eq("archived", false)
      .not("project_id", "is", null)
      .order("updated_at", { ascending: false })
      .limit(300),
    db
      .from("logic_project_files")
      .select("project_id")
      .eq("user_id", user.id),
  ]);

  if (error || chatsError || filesError) return NextResponse.json({ error: "Could not load projects" }, { status: 500 });

  const chatMap = new Map<string, Array<{ id: string; title: string; updated_at: string }>>();
  for (const c of (chats ?? []) as Array<{ id: string; title: string; project_id: string; updated_at: string }>) {
    const arr = chatMap.get(c.project_id) ?? [];
    arr.push({ id: c.id, title: c.title, updated_at: c.updated_at });
    chatMap.set(c.project_id, arr);
  }

  const fileCounts = new Map<string, number>();
  for (const f of (files ?? []) as Array<{ project_id: string }>) {
    fileCounts.set(f.project_id, (fileCounts.get(f.project_id) ?? 0) + 1);
  }

  return NextResponse.json(
    {
      projects: (projects ?? []).map((p: { id: string }) => {
        const list = chatMap.get(p.id) ?? [];
        return {
          ...p,
          chats: list.length,
          fileCount: fileCounts.get(p.id) ?? 0,
          recentChats: list.slice(0, 15),
        };
      }),
    },
    { headers: noStore },
  );
}

/** Create a project cleanly with Zod validation and per-user ownership. */
export async function POST(request: Request) {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const parsed = ProjectInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid project" }, { status: 422 });
  }

  const { count } = await db
    .from("logic_projects")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id);

  if ((count ?? 0) >= 100) {
    return NextResponse.json({ error: "You can have up to 100 projects. Delete one to add another." }, { status: 409 });
  }

  const { data, error } = await db
    .from("logic_projects")
    .insert({ user_id: user.id, ...parsed.data })
    .select("id, name, description, instructions, icon, color, memory_enabled, updated_at")
    .single();

  if (error || !data) {
    return NextResponse.json({ error: "Could not create the project. Please try again." }, { status: 500 });
  }

  return NextResponse.json(
    { project: { ...data, chats: 0, fileCount: 0, recentChats: [] } },
    { status: 201, headers: noStore },
  );
}
