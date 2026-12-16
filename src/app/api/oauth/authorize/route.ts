import { NextResponse } from "next/server";
import { z } from "zod";
import { getSignedInUser } from "@/lib/logic/server";
import { generateAuthCode } from "@/lib/mcp/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabaseAdmin as any;

const AuthorizeBody = z.object({
  client_id: z.string().min(1).max(120),
  redirect_uri: z.string().min(5).max(500),
  code_challenge: z.string().min(20).max(200),
  code_challenge_method: z.literal("S256"),
  state: z.string().max(400).optional(),
  scope: z.string().max(400).optional(),
  resource: z.string().max(300).optional(),
});

export async function POST(req: Request) {
  const user = await getSignedInUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const parsed = AuthorizeBody.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_request", detail: parsed.error.issues[0]?.message }, { status: 400 });
  }

  const { data: client } = await db
    .from("oauth_clients")
    .select("client_id, redirect_uris")
    .eq("client_id", parsed.data.client_id)
    .maybeSingle();

  if (!client || !Array.isArray(client.redirect_uris) || !client.redirect_uris.includes(parsed.data.redirect_uri)) {
    return NextResponse.json({ error: "invalid_client", error_description: "Unknown client or unapproved redirect_uri." }, { status: 400 });
  }

  const { raw: code, hash: codeHash } = generateAuthCode();
  const scopes = (parsed.data.scope || "mcp:read mcp:ask").split(/\s+/).filter(Boolean).slice(0, 8);
  const expiresAt = new Date(Date.now() + 5 * 60_000).toISOString();

  const { error } = await db.from("oauth_auth_codes").insert({
    code_hash: codeHash,
    client_id: client.client_id,
    user_id: user.id,
    redirect_uri: parsed.data.redirect_uri,
    code_challenge: parsed.data.code_challenge,
    code_challenge_method: "S256",
    resource: parsed.data.resource ?? null,
    scopes,
    expires_at: expiresAt,
  });

  if (error) {
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }

  if (parsed.data.redirect_uri === "urn:ietf:wg:oauth:2.0:oob") {
    return NextResponse.json({
      redirectTo: null,
      code,
      state: parsed.data.state ?? null,
    });
  }

  const redirect = new URL(parsed.data.redirect_uri);
  redirect.searchParams.set("code", code);
  if (parsed.data.state) redirect.searchParams.set("state", parsed.data.state);

  return NextResponse.json({
    redirectTo: redirect.toString(),
    code,
    state: parsed.data.state ?? null,
  });
}
