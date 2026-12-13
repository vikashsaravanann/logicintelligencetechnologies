import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { clientIp, rateLimit } from "@/lib/ai/rate-limit";
import { findAuthUserByEmail, issueSignupCode } from "@/lib/auth/otp/email-codes";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bodySchema = z.object({ email: z.string().trim().toLowerCase().email().max(254) });

/**
 * Sends a new code to an account that has not been confirmed yet. Replies
 * the same way whether or not the account exists.
 */
export async function POST(req: NextRequest) {
  const ip = clientIp(req);
  if (!(await rateLimit(`resend-code:${ip}`, 5, 15 * 60_000))) {
    return NextResponse.json({ ok: false, error: "Too many requests. Please wait a few minutes." }, { status: 429 });
  }
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Enter a valid email." }, { status: 400 });

  const user = await findAuthUserByEmail(parsed.data.email);
  if (user && !user.email_confirmed_at) {
    const name = (user.user_metadata?.full_name as string | undefined) ?? null;
    const issued = await issueSignupCode(parsed.data.email, name);
    if (!issued.ok && issued.reason === "cooldown") {
      return NextResponse.json({ ok: false, error: "Please wait a little before requesting another code." }, { status: 429 });
    }
    if (!issued.ok) {
      return NextResponse.json({ ok: false, error: "We could not send the email. Please try again shortly." }, { status: 503 });
    }
  }
  return NextResponse.json({ ok: true });
}
