import { NextResponse } from "next/server";
import { z } from "zod";
import { authenticateDeveloperRequest } from "@/lib/mcp/auth";
import { db } from "@/lib/logic/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function err(status: number, type: string, message: string) {
  return NextResponse.json({ error: { type, message } }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function GET(req: Request) {
  const auth = await authenticateDeveloperRequest(req);
  if (!auth) return err(401, "authentication_error", "Unauthorized");

  const { data, error } = await db
    .from("logic_conversations")
    .select("id, title, created_at, updated_at")
    .eq("user_id", auth.userId)
    .eq("archived", false)
    .order("updated_at", { ascending: false })
    .limit(50);

  if (error) return err(500, "api_error", "Could not load sessions");

  return NextResponse.json({ object: "list", data: data ?? [] }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  const auth = await authenticateDeveloperRequest(req);
  if (!auth) return err(401, "authentication_error", "Unauthorized");

  const parsed = z
    .object({ title: z.string().trim().min(1).max(120).default("CLI / API Session") })
    .safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return err(400, "invalid_request_error", "Invalid title");

  const { data, error } = await db
    .from("logic_conversations")
    .insert({ user_id: auth.userId, title: parsed.data.title })
    .select("id, title, created_at, updated_at")
    .single();

  if (error || !data) return err(500, "api_error", "Could not create session");

  return NextResponse.json(data, { status: 201, headers: { "Cache-Control": "no-store" } });
}
