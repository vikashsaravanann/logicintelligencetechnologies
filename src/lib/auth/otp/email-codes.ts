import "server-only";

import crypto from "node:crypto";
import * as React from "react";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { sendEmail } from "@/lib/email/send-email";
import EmailVerificationCodeEmail from "@/emails/email-verification-code-email";

export const CODE_TTL_MINUTES = 10;
export const MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_MS = 45_000;

function codeSecret(): string {
  const secret = process.env.EMAIL_CODE_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) throw new Error("EMAIL_CODE_SECRET (or SUPABASE_SERVICE_ROLE_KEY) must be set to issue verification codes.");
  return secret;
}

/** HMAC so a database leak does not reveal live codes. */
export function hashCode(email: string, code: string): string {
  return crypto.createHmac("sha256", codeSecret()).update(`${email.toLowerCase()}:${code}`).digest("hex");
}

export function safeEqualHex(a: string, b: string): boolean {
  const ab = Buffer.from(a, "hex");
  const bb = Buffer.from(b, "hex");
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}

export type IssueResult = { ok: true } | { ok: false; reason: "cooldown" | "send_failed" };

/**
 * Creates a fresh 6-digit code (older unused codes stop working) and emails it.
 */
export async function issueSignupCode(email: string, name: string | null, ipHash?: string): Promise<IssueResult> {
  const normalized = email.trim().toLowerCase();

  const { data: latest } = await supabaseAdmin
    .from("email_verification_codes")
    .select("created_at")
    .eq("email", normalized)
    .eq("purpose", "signup")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (latest && Date.now() - new Date(latest.created_at).getTime() < RESEND_COOLDOWN_MS) {
    return { ok: false, reason: "cooldown" };
  }

  await supabaseAdmin
    .from("email_verification_codes")
    .update({ consumed_at: new Date().toISOString() })
    .eq("email", normalized)
    .eq("purpose", "signup")
    .is("consumed_at", null);

  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
  const { error } = await supabaseAdmin.from("email_verification_codes").insert({
    email: normalized,
    purpose: "signup",
    code_hash: hashCode(normalized, code),
    expires_at: new Date(Date.now() + CODE_TTL_MINUTES * 60_000).toISOString(),
    ip_hash: ipHash ?? null,
  });
  if (error) throw new Error(`Could not store verification code: ${error.message}`);

  const sent = await sendEmail({
    to: normalized,
    from: "noReply",
    subject: `${code} is your Logic Intelligence Technologies verification code`,
    react: React.createElement(EmailVerificationCodeEmail, {
      recipientName: name?.split(" ")[0] || "there",
      code,
      expiresInMinutes: CODE_TTL_MINUTES,
    }),
    category: "transactional",
    templateKey: "email-verification-code",
    eventType: "auth_email_code",
  });
  return sent.success ? { ok: true } : { ok: false, reason: "send_failed" };
}

export type CheckResult = { ok: true } | { ok: false; reason: "invalid" | "expired" | "locked" | "unavailable" };

/** Checks a submitted code. Wrong guesses count; after 5 the code is dead. */
export async function checkSignupCode(email: string, code: string): Promise<CheckResult> {
  const normalized = email.trim().toLowerCase();
  const { data: row, error } = await supabaseAdmin
    .from("email_verification_codes")
    .select("id, code_hash, attempts, expires_at")
    .eq("email", normalized)
    .eq("purpose", "signup")
    .is("consumed_at", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) return { ok: false, reason: "unavailable" };
  if (!row) return { ok: false, reason: "expired" };
  if (row.attempts >= MAX_ATTEMPTS) return { ok: false, reason: "locked" };
  if (new Date(row.expires_at).getTime() < Date.now()) return { ok: false, reason: "expired" };

  // Every try is counted before the code is compared, and only one of several simultaneous tries gets each count.
  // Many guesses at the same moment therefore cannot get past the limit.
  const { data: counted, error: countError } = await supabaseAdmin
    .from("email_verification_codes")
    .update({ attempts: row.attempts + 1 })
    .eq("id", row.id)
    .eq("attempts", row.attempts)
    .is("consumed_at", null)
    .select("id");
  if (countError || !counted?.length) return { ok: false, reason: "unavailable" };

  if (!/^\d{6}$/.test(code) || !safeEqualHex(hashCode(normalized, code), row.code_hash)) {
    return { ok: false, reason: row.attempts + 1 >= MAX_ATTEMPTS ? "locked" : "invalid" };
  }

  const now = new Date().toISOString();
  const { error: useError } = await supabaseAdmin
    .from("email_verification_codes")
    .update({ verified_at: now, consumed_at: now })
    .eq("id", row.id);
  return useError ? { ok: false, reason: "unavailable" } : { ok: true };
}

/**
 * Finds an auth user by email without sending anything. A "recovery" link is
 * only built (never used or sent) and, unlike "magiclink", never creates a
 * user for an unknown address — it just returns "not found".
 */
export async function findAuthUserByEmail(email: string) {
  const { data, error } = await supabaseAdmin.auth.admin.generateLink({ type: "recovery", email });
  if (error || !data?.user) return null;
  return data.user;
}
