import { NextResponse } from "next/server";
import { z } from "zod";
import { db, getSignedInUser } from "@/lib/logic/server";
import { limitByUser } from "@/lib/security/rate-limit-response";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "private, no-store" };

export const ProjectInput = z.object({
  name: z.string().trim().min(1, "Give the project a name").max(80),
  description: z.string().trim().max(300).default(""),
  instructions: z.string().trim().max(2000).default(""),
});

/** The signed-in user's projects with how many chats each holds. */
export async function GET() {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const [{ data: projects, error }, { data: chats }] = await Promise.all([
    db.from("logic_projects").select("id, name, description, instructions, updated_at").eq("user_id", user.id).order("updated_at", { ascending: false }).limit(100),
    db.from("logic_conversations").select("project_id").eq("user_id", user.id).eq("archived", false).not("project_id", "is", null),
  ]);
  if (error) return NextResponse.json({ error: "Could not load projects" }, { status: 500 });
  const counts = new Map<string, number>();
  for (const c of (chats ?? []) as { project_id: string }[]) counts.set(c.project_id, (counts.get(c.project_id) ?? 0) + 1);
  return NextResponse.json({ projects: (projects ?? []).map((p: { id: string }) => ({ ...p, chats: counts.get(p.id) ?? 0 })) }, { headers: noStore });
}

/** Create a project. */
export async function POST(request: Request) {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const limited = await limitByUser(user.id, "logic:projects", 30);
  if (limited) return limited;
  const parsed = ProjectInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid project" }, { status: 422 });
  const { count } = await db.from("logic_projects").select("id", { count: "exact", head: true }).eq("user_id", user.id);
  if ((count ?? 0) >= 100) return NextResponse.json({ error: "You can have up to 100 projects. Delete one to add another." }, { status: 409 });
  const { data, error } = await db.from("logic_projects").insert({ user_id: user.id, ...parsed.data }).select("id, name, description, instructions, updated_at").single();
  if (error || !data) return NextResponse.json({ error: "Could not create the project" }, { status: 500 });
  return NextResponse.json({ project: { ...data, chats: 0 } }, { status: 201, headers: noStore });
}
