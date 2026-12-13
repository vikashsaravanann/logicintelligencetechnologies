import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { clientIp, rateLimit } from "@/lib/ai/rate-limit";
import { findAuthUserByEmail, issueSignupCode } from "@/lib/auth/otp/email-codes";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bodySchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(8).max(128),
});

/**
 * Creates an unconfirmed account and emails a 6-digit code. The email is
 * sent by LIT's own mailer, so it does not depend on Supabase's hosted
 * auth-mail rate limit.
 */
export async function POST(req: NextRequest) {
  const ip = clientIp(req);
  if (!(await rateLimit(`signup:${ip}`, 5, 15 * 60_000))) {
    return NextResponse.json({ ok: false, error: "Too many sign-up attempts. Please wait a few minutes." }, { status: 429 });
  }
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Enter your name, a valid email and a password of at least 8 characters." }, { status: 400 });
  }
  const { name, email, password } = parsed.data;

  const existing = await findAuthUserByEmail(email);
  if (existing?.email_confirmed_at) {
    return NextResponse.json({ ok: false, error: "An account with this email already exists. Please sign in." }, { status: 409 });
  }

  if (existing) {
    // Unconfirmed earlier attempt: take the new password and name, send a fresh code.
    const { error } = await supabaseAdmin.auth.admin.updateUserById(existing.id, {
      password,
      user_metadata: { ...(existing.user_metadata ?? {}), full_name: name },
    });
    if (error) return NextResponse.json({ ok: false, error: "Could not update your account. Please try again." }, { status: 500 });
  } else {
    const { error } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: false,
      user_metadata: { full_name: name },
    });
    if (error) {
      console.error("[signup] createUser failed", error.message);
      return NextResponse.json({ ok: false, error: "Could not create your account. Please try again." }, { status: 500 });
    }
  }

  const ipHash = crypto.createHash("sha256").update(ip).digest("hex");
  const issued = await issueSignupCode(email, name, ipHash);
  if (!issued.ok && issued.reason === "send_failed") {
    return NextResponse.json(
      { ok: false, error: "We could not send the verification email. Please try again in a minute." },
      { status: 503 }
    );
  }
  return NextResponse.json({ ok: true });
}
