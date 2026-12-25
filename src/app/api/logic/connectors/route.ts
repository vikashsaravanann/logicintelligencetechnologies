import { must } from "@/lib/supabase/read";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db, getSignedInUser } from "@/lib/logic/server";
import { isSafeHttpUrl } from "@/lib/email/validation";
import { rateLimit } from "@/lib/ai/rate-limit";

export const runtime = "nodejs";
const noStore = { "Cache-Control": "private, no-store" };

export type CustomMcpServer = {
  id: string;
  name: string;
  url: string;
  readOnly: boolean;
  confirmedAt: string;
};

export type ConnectorsPrefs = {
  enabledBuiltins: string[];
  customMcpServers: CustomMcpServer[];
};

const DEFAULT_BUILTINS = ["lit_universal_mcp", "lit_web_research", "lit_document_reader"];

async function loadConnectors(userId: string): Promise<ConnectorsPrefs> {
  const data = await must(db.from("user_settings").select("prefs").eq("user_id", userId).maybeSingle());
  const c = ((data?.prefs as { connectors?: Partial<ConnectorsPrefs> } | null)?.connectors ?? {}) as Partial<ConnectorsPrefs>;
  return {
    enabledBuiltins: Array.isArray(c.enabledBuiltins) ? c.enabledBuiltins : DEFAULT_BUILTINS,
    customMcpServers: Array.isArray(c.customMcpServers) ? c.customMcpServers : [],
  };
}

async function saveConnectors(userId: string, next: ConnectorsPrefs) {
  const data = await must(db.from("user_settings").select("prefs").eq("user_id", userId).maybeSingle());
  const prev = (data?.prefs ?? {}) as Record<string, unknown>;
  await must(db
    .from("user_settings")
    .upsert({ user_id: userId, prefs: { ...prev, connectors: next }, updated_at: new Date().toISOString() }, { onConflict: "user_id" }));
}

export async function GET() {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  return NextResponse.json({ connectors: await loadConnectors(user.id) }, { headers: noStore });
}

export async function PATCH(request: Request) {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const parsed = z.object({ enabledBuiltins: z.array(z.string().min(1).max(60)).max(20) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid connector selection" }, { status: 422 });
  const cur = await loadConnectors(user.id);
  const next: ConnectorsPrefs = { ...cur, enabledBuiltins: parsed.data.enabledBuiltins };
  await saveConnectors(user.id, next);
  return NextResponse.json({ connectors: next }, { headers: noStore });
}

const AddMcp = z.object({
  name: z.string().trim().min(1).max(60),
  url: z.string().trim().url().max(300),
  readOnly: z.boolean().default(true),
});

export async function POST(request: Request) {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  if (!(await rateLimit(`logic:mcpadd:${user.id}`, 15, 60_000))) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }
  const parsed = AddMcp.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Enter a valid HTTPS URL and name." }, { status: 422 });
  }
  if (!parsed.data.url.startsWith("https://") || !isSafeHttpUrl(parsed.data.url)) {
    return NextResponse.json({ error: "External MCP servers must use a public HTTPS endpoint (private/localhost addresses are blocked)." }, { status: 422 });
  }

  const cur = await loadConnectors(user.id);
  if (cur.customMcpServers.length >= 10) {
    return NextResponse.json({ error: "Maximum of 10 external MCP servers allowed." }, { status: 422 });
  }

  const entry: CustomMcpServer = {
    id: randomUUID(),
    name: parsed.data.name,
    url: parsed.data.url,
    readOnly: parsed.data.readOnly,
    confirmedAt: new Date().toISOString(),
  };
  const next: ConnectorsPrefs = { ...cur, customMcpServers: [entry, ...cur.customMcpServers] };
  await saveConnectors(user.id, next);
  return NextResponse.json({ connectors: next }, { status: 201, headers: noStore });
}

export async function DELETE(request: Request) {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Server id required" }, { status: 422 });
  const cur = await loadConnectors(user.id);
  const next: ConnectorsPrefs = { ...cur, customMcpServers: cur.customMcpServers.filter((s) => s.id !== id) };
  await saveConnectors(user.id, next);
  return NextResponse.json({ connectors: next }, { headers: noStore });
}
