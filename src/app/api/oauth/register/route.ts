import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { clientIp, rateLimit } from "@/lib/ai/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabaseAdmin as any;

const HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "no-store",
};

function isAllowedRedirectUri(raw: string): boolean {
  if (raw === "urn:ietf:wg:oauth:2.0:oob") return true;
  try {
    const u = new URL(raw);
    if (u.protocol === "https:") return true;
    if (u.protocol === "http:" && (u.hostname === "localhost" || u.hostname === "127.0.0.1")) return true;
    if (/^(cursor|vscode|vscode-insiders|claude|chatgpt|antigravity|logic-si):$/.test(u.protocol)) return true;
    return false;
  } catch {
    return false;
  }
}

const RegisterSchema = z.object({
  client_name: z.string().trim().min(1).max(120).default("MCP Client"),
  redirect_uris: z.array(z.string().url().or(z.string().min(5))).min(1).max(8),
  grant_types: z.array(z.string()).optional(),
  scope: z.string().max(400).optional(),
});

export async function POST(req: Request) {
  if (!(await rateLimit(`oauth:dcr:${clientIp(req)}`, 30, 15 * 60_000))) {
    return NextResponse.json({ error: "rate_limit_exceeded" }, { status: 429, headers: HEADERS });
  }

  const parsed = RegisterSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success || !parsed.data.redirect_uris.every(isAllowedRedirectUri)) {
    return NextResponse.json(
      { error: "invalid_client_metadata", error_description: "Provide valid https://, localhost, or IDE custom-scheme redirect_uris." },
      { status: 400, headers: HEADERS },
    );
  }

  const clientId = `lit_client_${randomUUID().replace(/-/g, "").slice(0, 24)}`;
  const scope = parsed.data.scope || "mcp:read mcp:ask mcp:memory:read mcp:memory:write";
  const grantTypes = parsed.data.grant_types?.length ? parsed.data.grant_types : ["authorization_code", "refresh_token"];

  const { error } = await db.from("oauth_clients").insert({
    client_id: clientId,
    client_name: parsed.data.client_name,
    redirect_uris: parsed.data.redirect_uris,
    grant_types: grantTypes,
    scope,
    is_public: true,
  });

  if (error) {
    return NextResponse.json({ error: "server_error", error_description: "Could not register client." }, { status: 500, headers: HEADERS });
  }

  return NextResponse.json(
    {
      client_id: clientId,
      client_name: parsed.data.client_name,
      redirect_uris: parsed.data.redirect_uris,
      grant_types: grantTypes,
      token_endpoint_auth_method: "none",
      scope,
    },
    { status: 201, headers: HEADERS },
  );
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: HEADERS });
}
