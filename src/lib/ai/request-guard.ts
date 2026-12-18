import "server-only";
import { timingSafeEqual } from "node:crypto";
import { requireVerifiedUser } from "@/lib/auth/require-user";
import { rateLimit } from "./rate-limit";

export const AI_MAX_OUTPUT_TOKENS = 1200;
export const AI_MAX_BODY_BYTES = 96 * 1024;

/**
 * True only when AI_EVAL_TOKEN is configured (at least 32 characters) and the
 * request presents it in the x-eval-token header. This lets the nightly RAG
 * golden eval authenticate to production without a user session; the same
 * value must be set as the AI_EVAL_TOKEN GitHub Actions secret.
 */
export function isAiEvalTokenValid(request: Request): boolean {
  const secret = process.env.AI_EVAL_TOKEN;
  const header = request.headers.get("x-eval-token");
  if (!secret || secret.length < 32 || !header) return false;
  const a = Buffer.from(header);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function guardAiRequest(request?: Request) {
  if (request && isAiEvalTokenValid(request)) {
    // The eval fires 10 cases back to back, so it gets its own bucket instead
    // of the 6/minute per-user limit, but still counts towards the global cap.
    if (!(await rateLimit("ai:eval:minute", 20, 60_000)) ||
        !(await rateLimit("ai:eval:day", 100, 24 * 60 * 60_000)) ||
        !(await rateLimit("ai:global:day", 1000, 24 * 60 * 60_000))) {
      return { ok: false as const, status: 429, error: "AI request limit reached or service unavailable" };
    }
    return { ok: true as const, user: { id: "" }, isEval: true as const };
  }
  const user = await requireVerifiedUser();
  if (!user) return { ok: false as const, status: 401, error: "Sign in with a verified account to use AI" };
  // Shared across all three endpoints: swapping endpoints cannot reset limits.
  if (!(await rateLimit(`ai:user:${user.id}:minute`, 6, 60_000)) ||
      !(await rateLimit(`ai:user:${user.id}:day`, 60, 24 * 60 * 60_000)) ||
      !(await rateLimit("ai:global:day", 1000, 24 * 60 * 60_000))) {
    return { ok: false as const, status: 429, error: "AI request limit reached or service unavailable" };
  }
  return { ok: true as const, user, isEval: false as const };
}

export class InvalidAiRequest extends Error {}

/** Enforce bytes while reading, including chunked requests without Content-Length. */
export async function readBoundedAiJson(request: Request): Promise<unknown> {
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > AI_MAX_BODY_BYTES) throw new InvalidAiRequest("Request too large");
  if (!request.body) throw new InvalidAiRequest("Missing body");
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let text = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > AI_MAX_BODY_BYTES) {
        await reader.cancel();
        throw new InvalidAiRequest("Request too large");
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
    try { return JSON.parse(text); } catch { throw new InvalidAiRequest("Invalid JSON"); }
  } finally {
    reader.releaseLock();
  }
}