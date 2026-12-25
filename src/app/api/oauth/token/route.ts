import { inBackground } from "@/lib/ops/background";
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { generateOAuthToken, pkceChallengeS256, sha256Hex } from "@/lib/mcp/auth";
import { notifyOAuthClientConnected } from "@/lib/email/send-ecosystem-email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabaseAdmin as any;

const HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Cache-Control": "no-store",
  Pragma: "no-cache",
};

const TRY_AGAIN = { error: "temporarily_unavailable", error_description: "Please try again in a moment." };

async function parseTokenBody(req: Request): Promise<Record<string, string>> {
  const ctype = req.headers.get("content-type") ?? "";
  if (ctype.includes("application/x-www-form-urlencoded")) {
    const form = new URLSearchParams(await req.text());
    const out: Record<string, string> = {};
    form.forEach((v, k) => {
      out[k] = v;
    });
    return out;
  }
  const j = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(j ?? {})) {
    if (typeof v === "string") out[k] = v;
  }
  return out;
}

export async function POST(req: Request) {
  const params = await parseTokenBody(req);
  const grantType = params.grant_type;

  if (grantType === "authorization_code") {
    const { code, client_id, redirect_uri, code_verifier } = params;
    if (!code || !client_id || !redirect_uri || !code_verifier) {
      return NextResponse.json({ error: "invalid_request", error_description: "Missing code, client_id, redirect_uri, or code_verifier." }, { status: 400, headers: HEADERS });
    }

    const codeHash = sha256Hex(code);
    const { data: row } = await db
      .from("oauth_auth_codes")
      .select("code_hash, client_id, user_id, redirect_uri, code_challenge, resource, scopes, expires_at, consumed_at")
      .eq("code_hash", codeHash)
      .maybeSingle();

    if (!row || row.consumed_at || new Date(row.expires_at).getTime() <= Date.now()) {
      return NextResponse.json({ error: "invalid_grant", error_description: "Authorization code is invalid or expired." }, { status: 400, headers: HEADERS });
    }
    if (row.client_id !== client_id || row.redirect_uri !== redirect_uri) {
      return NextResponse.json({ error: "invalid_grant", error_description: "Client or redirect_uri mismatch." }, { status: 400, headers: HEADERS });
    }
    if (pkceChallengeS256(code_verifier) !== row.code_challenge) {
      return NextResponse.json({ error: "invalid_grant", error_description: "PKCE code_verifier verification failed." }, { status: 400, headers: HEADERS });
    }

    // A code works once: only the request that marks it as used receives tokens.
    const { data: used, error: useError } = await db
      .from("oauth_auth_codes")
      .update({ consumed_at: new Date().toISOString() })
      .eq("code_hash", codeHash)
      .is("consumed_at", null)
      .select("code_hash");
    if (useError) return NextResponse.json(TRY_AGAIN, { status: 503, headers: HEADERS });
    if (!used?.length) {
      return NextResponse.json({ error: "invalid_grant", error_description: "Authorization code is invalid or expired." }, { status: 400, headers: HEADERS });
    }

    const access = generateOAuthToken("lit_oa_");
    const refresh = generateOAuthToken("lit_or_");
    const ttlSec = 3600;
    const expiresAt = new Date(Date.now() + ttlSec * 1000).toISOString();
    const refreshExpiresAt = new Date(Date.now() + 30 * 86_400_000).toISOString();

    const { error: storeError } = await db.from("oauth_tokens").insert({
      token_hash: access.hash,
      refresh_token_hash: refresh.hash,
      client_id: row.client_id,
      user_id: row.user_id,
      resource: row.resource,
      scopes: row.scopes,
      expires_at: expiresAt,
      refresh_expires_at: refreshExpiresAt,
    });
    if (storeError) return NextResponse.json(TRY_AGAIN, { status: 503, headers: HEADERS });

    const scopes = Array.isArray(row.scopes) ? (row.scopes as string[]) : ["mcp:read", "mcp:ask"];
    inBackground(async () => {
      try {
        const { data: client } = await db
          .from("oauth_clients")
          .select("client_name")
          .eq("client_id", row.client_id)
          .maybeSingle();
        await notifyOAuthClientConnected({
          userId: row.user_id,
          clientId: row.client_id,
          clientName: client?.client_name || row.client_id,
          scopes,
        });
      } catch {
        /* never fail OAuth token grant on email */
      }
    });

    return NextResponse.json(
      {
        access_token: access.raw,
        token_type: "Bearer",
        expires_in: ttlSec,
        refresh_token: refresh.raw,
        scope: scopes.join(" "),
      },
      { headers: HEADERS },
    );
  }

  if (grantType === "refresh_token") {
    const { refresh_token, client_id } = params;
    if (!refresh_token) {
      return NextResponse.json({ error: "invalid_request" }, { status: 400, headers: HEADERS });
    }
    const rHash = sha256Hex(refresh_token);
    const { data: old } = await db
      .from("oauth_tokens")
      .select("id, client_id, user_id, resource, scopes, refresh_expires_at, revoked_at")
      .eq("refresh_token_hash", rHash)
      .maybeSingle();

    if (!old || old.revoked_at || new Date(old.refresh_expires_at).getTime() <= Date.now() || (client_id && old.client_id !== client_id)) {
      return NextResponse.json({ error: "invalid_grant" }, { status: 400, headers: HEADERS });
    }

    const { data: replaced, error: replaceError } = await db
      .from("oauth_tokens")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", old.id)
      .is("revoked_at", null)
      .select("id");
    if (replaceError) return NextResponse.json(TRY_AGAIN, { status: 503, headers: HEADERS });
    if (!replaced?.length) return NextResponse.json({ error: "invalid_grant" }, { status: 400, headers: HEADERS });

    const access = generateOAuthToken("lit_oa_");
    const nextRefresh = generateOAuthToken("lit_or_");
    const ttlSec = 3600;
    const { error: storeError } = await db.from("oauth_tokens").insert({
      token_hash: access.hash,
      refresh_token_hash: nextRefresh.hash,
      client_id: old.client_id,
      user_id: old.user_id,
      resource: old.resource,
      scopes: old.scopes,
      expires_at: new Date(Date.now() + ttlSec * 1000).toISOString(),
      refresh_expires_at: new Date(Date.now() + 30 * 86_400_000).toISOString(),
    });
    if (storeError) {
      // The connected app keeps its old refresh token and can simply ask again.
      await db.from("oauth_tokens").update({ revoked_at: null }).eq("id", old.id);
      return NextResponse.json(TRY_AGAIN, { status: 503, headers: HEADERS });
    }

    return NextResponse.json(
      {
        access_token: access.raw,
        token_type: "Bearer",
        expires_in: ttlSec,
        refresh_token: nextRefresh.raw,
        scope: Array.isArray(old.scopes) ? old.scopes.join(" ") : "mcp:read mcp:ask",
      },
      { headers: HEADERS },
    );
  }

  return NextResponse.json({ error: "unsupported_grant_type" }, { status: 400, headers: HEADERS });
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: HEADERS });
}
