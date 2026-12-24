import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { hashApiKey, looksLikeApiKey } from "@/lib/logic/api-keys";
import { log } from "@/lib/ops/log";
import { usageAlerts, type UsageAfter } from "@/lib/billing/usage-alert";
import { usageLimitsFor, type UsageLimits } from "@/lib/logic/server";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabaseAdmin as any;

export const SITE_ORIGIN = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.logicintelligencetechnologies.in").replace(/\/+$/, "");

export const MCP_SCOPES = ["mcp:read", "mcp:ask", "mcp:memory:read", "mcp:memory:write", "messages", "files"] as const;

export type McpAuthContext = {
  userId: string;
  email: string;
  displayName: string;
  planId: UsageLimits["planId"];
  quota: UsageLimits;
  scopes: string[];
  authKind: "oauth" | "api_key";
  apiKeyId?: string;
  apiKeyRequests?: number;
};

export function sha256Hex(raw: string): string {
  return createHash("sha256").update(raw, "utf8").digest("hex");
}

export function pkceChallengeS256(verifier: string): string {
  return createHash("sha256").update(verifier, "ascii").digest("base64url");
}

export function generateOAuthToken(prefix: "lit_oa_" | "lit_or_"): { raw: string; hash: string } {
  const raw = `${prefix}${randomBytes(32).toString("base64url")}`;
  return { raw, hash: sha256Hex(raw) };
}

export function generateAuthCode(): { raw: string; hash: string } {
  const raw = `lit_oc_${randomBytes(24).toString("base64url")}`;
  return { raw, hash: sha256Hex(raw) };
}

export function unauthorizedMcpHeaders(): Record<string, string> {
  return {
    "WWW-Authenticate": `Bearer resource_metadata="${SITE_ORIGIN}/.well-known/oauth-protected-resource", scope="mcp:read mcp:ask"`,
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Expose-Headers": "Mcp-Session-Id, MCP-Protocol-Version, WWW-Authenticate",
    "Cache-Control": "no-store",
  };
}

/**
 * Resolve strictly authenticated MCP / Developer caller context from either
 * OAuth 2.1 access token (`lit_oa_...`) or Developer API Key (`lsi_live_...`).
 */
export async function authenticateDeveloperBearer(authHeader: string | null): Promise<McpAuthContext | null> {
  const token = (authHeader ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!token) return null;

  if (token.startsWith("lit_oa_")) {
    const hash = sha256Hex(token);
    const { data: row } = await db
      .from("oauth_tokens")
      .select("user_id, scopes, expires_at, revoked_at")
      .eq("token_hash", hash)
      .maybeSingle();
    if (!row || row.revoked_at) return null;
    if (new Date(row.expires_at).getTime() <= Date.now()) return null;

    const { data: auth } = await db.auth.admin.getUserById(row.user_id);
    const user = auth?.user;
    if (!user) return null;
    const quota = await usageLimitsFor(user);
    return {
      userId: user.id,
      email: user.email ?? "",
      displayName: (user.user_metadata?.full_name as string | undefined) ?? "",
      planId: quota.planId,
      quota,
      scopes: Array.isArray(row.scopes) ? row.scopes : ["mcp:read", "mcp:ask"],
      authKind: "oauth",
    };
  }

  if (looksLikeApiKey(token)) {
    const hash = hashApiKey(token);
    const { data: key } = await db
      .from("logic_api_keys")
      .select("id, user_id, requests, scopes, expires_at, revoked_at")
      .eq("key_hash", hash)
      .maybeSingle();
    if (!key || key.revoked_at) return null;
    if (key.expires_at && new Date(key.expires_at).getTime() <= Date.now()) return null;

    const { data: auth } = await db.auth.admin.getUserById(key.user_id);
    const user = auth?.user;
    if (!user) return null;
    const quota = await usageLimitsFor(user);
    return {
      userId: user.id,
      email: user.email ?? "",
      displayName: (user.user_metadata?.full_name as string | undefined) ?? "",
      planId: quota.planId,
      quota,
      scopes: Array.isArray(key.scopes) && key.scopes.length ? key.scopes : ["messages", "mcp:read", "mcp:ask", "files"],
      authKind: "api_key",
      apiKeyId: key.id,
      apiKeyRequests: typeof key.requests === "number" ? key.requests : 0,
    };
  }

  return null;
}

export async function authenticateDeveloperRequest(req: Request): Promise<McpAuthContext | null> {
  const bearer = req.headers.get("authorization");
  const xApiKey = req.headers.get("x-api-key");
  return authenticateDeveloperBearer(bearer || (xApiKey ? `Bearer ${xApiKey.trim()}` : null));
}

export function hasDeveloperScope(ctx: McpAuthContext, required: string): boolean {
  return ctx.scopes.includes(required) || ctx.scopes.includes("*");
}

/**
 * Saves one request for the Console and the Live AI Activity page, and raises the key's counter in the same step.
 * It never fails the reply itself, but a problem with saving is always logged.
 */
export async function recordDeveloperUsage(opts: {
  userId: string;
  apiKeyId?: string | null;
  source: "web" | "cli" | "mcp" | "api";
  /** Model label, or the name of the tool that ran. */
  model: string;
  /** Id of the price card (swift, core, …). Leave out for work that has no token price. */
  modelId?: string;
  endpoint: string;
  inputTokens?: number;
  cachedTokens?: number;
  outputTokens?: number;
  latencyMs: number;
  statusCode: number;
}): Promise<void> {
  const whole = (n: number | undefined) => Math.max(0, Math.round(n ?? 0));
  try {
    const { data, error } = await db.rpc("logic_record_usage", {
      p_user: opts.userId,
      p_api_key: opts.apiKeyId ?? null,
      p_source: opts.source,
      p_model: opts.model,
      p_rate_card: opts.modelId ?? null,
      p_endpoint: opts.endpoint,
      p_input: whole(opts.inputTokens),
      p_cached: whole(opts.cachedTokens),
      p_output: whole(opts.outputTokens),
      p_latency_ms: whole(opts.latencyMs),
      p_status: opts.statusCode,
    });
    if (error) return log("error", "usage.record_failed", { endpoint: opts.endpoint, error: error.message });
    for (const alert of data ? usageAlerts(data as UsageAfter) : []) {
      const { notifyFounder } = await import("@/lib/omnichannel/founder");
      const today = new Date(Date.now() + 330 * 60_000).toISOString();
      await notifyFounder({ kind: "usage", message: alert.message }, `usage:${alert.key}:${opts.apiKeyId ?? "all"}:${today.slice(0, alert.key === "key-hour" ? 13 : 10)}`);
    }
  } catch (error) {
    log("error", "usage.record_failed", { endpoint: opts.endpoint, error });
  }
}
