import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { clientIp, rateLimit } from "@/lib/ai/rate-limit";
import { checkSignupCode, findAuthUserByEmail } from "@/lib/auth/otp/email-codes";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bodySchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  code: z.string().trim().regex(/^\d{6}$/),
});

const MESSAGES = {
  invalid: "That code is not right. Check the email and try again.",
  expired: "This code has expired. Request a new one.",
  locked: "Too many wrong attempts. Request a new code.",
  unavailable: "The code could not be checked. Please try again in a moment.",
} as const;

/** Confirms the email when the 6-digit code matches; the browser then signs in. */
export async function POST(req: NextRequest) {
  const ip = clientIp(req);
  if (!(await rateLimit(`verify-code:${ip}`, 20, 15 * 60_000))) {
    return NextResponse.json({ ok: false, error: "Too many attempts. Please wait a few minutes." }, { status: 429 });
  }
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Enter the 6-digit code from your email." }, { status: 400 });
  }
  const { email, code } = parsed.data;

  const result = await checkSignupCode(email, code);
  if (!result.ok) {
    return NextResponse.json({ ok: false, error: MESSAGES[result.reason], reason: result.reason }, { status: 400 });
  }

  const user = await findAuthUserByEmail(email);
  if (!user) return NextResponse.json({ ok: false, error: "Account not found. Please sign up again." }, { status: 404 });
  if (!user.email_confirmed_at) {
    const { error } = await supabaseAdmin.auth.admin.updateUserById(user.id, { email_confirm: true });
    if (error) return NextResponse.json({ ok: false, error: "Could not confirm your email. Please try again." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
