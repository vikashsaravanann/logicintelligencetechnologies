import { createHash } from "node:crypto";
import * as React from "react";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import EmailVerificationCodeEmail from "@/emails/email-verification-code-email";
import PasswordResetEmail from "@/emails/password-reset-email";
import { COMPANY } from "@/config/company";
import { clientIp, rateLimit } from "@/lib/ai/rate-limit";
import { sendEmail } from "@/lib/email/send-email";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bodySchema = z.object({ kind: z.enum(["reset", "code"]), email: z.string().trim().toLowerCase().email().max(254) });
/** Supabase accepts these one-time codes for one hour. */
const VALID_MINUTES = 60;
/** A key for the mail queue that does not contain the one-time token. */
const once = (token: string) => createHash("sha256").update(token).digest("hex").slice(0, 32);

/**
 * The email for a new password and the 6-digit sign-in code. The website sends both itself, because the standard emails of
 * Supabase have no code, a strict hourly limit and a different design. The answer never says whether an account exists.
 */
export async function POST(req: NextRequest) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Enter a valid email address." }, { status: 400 });
  const { kind, email } = parsed.data;
  const free = (await rateLimit(`email-access:${clientIp(req)}`, 6, 15 * 60_000)) && (await rateLimit(`email-access:${kind}:${email}`, 3, 15 * 60_000));
  if (!free) return NextResponse.json({ ok: false, error: "Too many requests. Please wait a few minutes." }, { status: 429 });

  const { data, error } = await supabaseAdmin.auth.admin.generateLink({ type: kind === "reset" ? "recovery" : "magiclink", email });
  const link = data?.properties, user = data?.user;
  if (kind === "reset") {
    // No account with this address: the same answer, and no email.
    if (error || !link?.hashed_token || !user) return NextResponse.json({ ok: true });
    const url = `${COMPANY.websiteUrl}/auth/confirm?${new URLSearchParams({ token_hash: link.hashed_token, type: "recovery", next: "/reset-password" })}`;
    const sent = await sendEmail({
      to: email, from: "noReply", subject: "Reset your password",
      react: React.createElement(PasswordResetEmail, { fullName: (user.user_metadata?.full_name as string | undefined)?.split(" ")[0] ?? "", resetLink: url }),
      category: "transactional", templateKey: "password-reset", eventType: "auth_password_reset", idempotencyKey: `password-reset:${once(link.hashed_token)}`,
    });
    if (!sent.success) return NextResponse.json({ ok: false, error: "We could not send the email. Please try again shortly." }, { status: 503 });
    return NextResponse.json({ ok: true });
  }

  if (error || !link?.email_otp) return NextResponse.json({ ok: false, error: "We could not send the code. Please try again shortly." }, { status: 503 });
  const sent = await sendEmail({
    to: email, from: "noReply", subject: `${link.email_otp} is your sign-in code`,
    react: React.createElement(EmailVerificationCodeEmail, { recipientName: (user?.user_metadata?.full_name as string | undefined)?.split(" ")[0] || "there", code: link.email_otp, expiresInMinutes: VALID_MINUTES, purpose: "signin" }),
    category: "transactional", templateKey: "email-verification-code", eventType: "auth_signin_code", idempotencyKey: `signin-code:${once(link.hashed_token)}`,
  });
  if (!sent.success) return NextResponse.json({ ok: false, error: "We could not send the email. Please try again shortly." }, { status: 503 });
  return NextResponse.json({ ok: true });
}
