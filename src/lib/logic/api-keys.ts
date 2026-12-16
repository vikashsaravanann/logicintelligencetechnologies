import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import type { LogicPlanId } from "@/config/logic-plans";

/** Logic API keys look like `lit_sk_<40 chars>`; only the SHA-256 hash is stored. */
export const KEY_PREFIX = "lit_sk_";

export function generateApiKey(): { key: string; hash: string; prefix: string; last4: string } {
  const key = KEY_PREFIX + randomBytes(30).toString("base64url").replace(/[-_]/g, "").slice(0, 40).padEnd(40, "0");
  return { key, hash: hashApiKey(key), prefix: key.slice(0, KEY_PREFIX.length + 4), last4: key.slice(-4) };
}

export function hashApiKey(key: string): string {
  return createHash("sha256").update(key, "utf8").digest("hex");
}

export function looksLikeApiKey(v: string): boolean {
  return /^lit_sk_[A-Za-z0-9]{40}$/.test(v);
}

export function sameHash(a: string, b: string): boolean {
  const x = Buffer.from(a, "hex");
  const y = Buffer.from(b, "hex");
  return x.length === y.length && timingSafeEqual(x, y);
}

export const VALID_KEY_SCOPES = ["messages", "mcp:read", "mcp:ask", "mcp:memory:read", "mcp:memory:write", "files"] as const;
export type LogicApiKeyScope = (typeof VALID_KEY_SCOPES)[number];

/**
 * Developer API key limits per tier (governed by each plan's token allowance so developers
 * on Account Included/Plus/Pro can connect CLI & MCP immediately, while Max unlocks 25 keys).
 */
export function apiKeyLimit(plan: LogicPlanId): number {
  if (plan === "max" || plan === "enterprise") return 25;
  if (plan === "pro") return 10;
  return 2;
}
