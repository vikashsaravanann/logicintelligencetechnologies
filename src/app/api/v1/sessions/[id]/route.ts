import { NextResponse } from "next/server";
import { z } from "zod";
import { authenticateDeveloperRequest } from "@/lib/mcp/auth";
import { db } from "@/lib/logic/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

function err(status: number, type: string, message: string) {
  return NextResponse.json({ error: { type, message } }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function GET(req: Request, { params }: Ctx) {
  const auth = await authenticateDeveloperRequest(req);
  if (!auth) return err(401, "authentication_error", "Unauthorized");

  const id = (await params).id;
  if (!z.string().uuid().safeParse(id).success) {
    return err(400, "invalid_request_error", "Session ID must be a UUID.");
  }

  const [{ data: convo }, { data: messages }] = await Promise.all([
    db
      .from("logic_conversations")
      .select("id, title, created_at, updated_at")
      .eq("id", id)
      .eq("user_id", auth.userId)
      .maybeSingle(),
    db
      .from("logic_messages")
      .select("id, role, content, model, created_at")
      .eq("conversation_id", id)
      .eq("user_id", auth.userId)
      .order("created_at", { ascending: true })
      .limit(200),
  ]);

  if (!convo) return err(404, "not_found_error", "Session not found");

  return NextResponse.json(
    { ...convo, messages: messages ?? [] },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function DELETE(req: Request, { params }: Ctx) {
  const auth = await authenticateDeveloperRequest(req);
  if (!auth) return err(401, "authentication_error", "Unauthorized");

  const id = (await params).id;
  if (!z.string().uuid().safeParse(id).success) {
    return err(400, "invalid_request_error", "Session ID must be a UUID.");
  }

  const { error } = await db
    .from("logic_conversations")
    .delete()
    .eq("id", id)
    .eq("user_id", auth.userId);

  if (error) return err(500, "api_error", "Could not delete session");

  return NextResponse.json({ id, deleted: true }, { headers: { "Cache-Control": "no-store" } });
}
