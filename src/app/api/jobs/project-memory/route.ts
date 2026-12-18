import { NextResponse } from "next/server";
import { z } from "zod";
import { withQStashSignature } from "@/lib/qstash/client";
import { db } from "@/lib/logic/server";
import { updateConversationProjectMemory } from "@/lib/projects/contextAssembler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Payload = z.object({
  userId: z.string().uuid(),
  projectId: z.string().uuid(),
  conversationId: z.string().uuid(),
});

async function handle(request: Request): Promise<Response> {
  const parsed = Payload.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid project-memory job payload" }, { status: 400 });

  const { userId, projectId, conversationId } = parsed.data;
  const { data: conversation, error: conversationError } = await db
    .from("logic_conversations")
    .select("id")
    .eq("id", conversationId)
    .eq("project_id", projectId)
    .eq("user_id", userId)
    .maybeSingle();
  if (conversationError) return NextResponse.json({ error: "Could not load project conversation" }, { status: 503 });
  if (!conversation) return NextResponse.json({ error: "Project conversation not found" }, { status: 404 });

  const { data: rows, error: messagesError } = await db
    .from("logic_messages")
    .select("role, content")
    .eq("conversation_id", conversationId)
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(4);
  if (messagesError) return NextResponse.json({ error: "Could not load project messages" }, { status: 503 });

  const userMessage = rows?.find((row: { role: string }) => row.role === "user");
  const assistantReply = rows?.find((row: { role: string }) => row.role === "assistant");
  if (!userMessage || !assistantReply) {
    return NextResponse.json({ error: "Project reply is not ready for memory update" }, { status: 503 });
  }

  await updateConversationProjectMemory({
    userId,
    projectId,
    conversationId,
    userMessage: userMessage.content,
    assistantReply: assistantReply.content,
  });
  return NextResponse.json({ ok: true });
}

export const POST = withQStashSignature("/api/jobs/project-memory", handle);
