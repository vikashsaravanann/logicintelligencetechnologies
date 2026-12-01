import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getPaymentRequestByToken } from "@/lib/payments/db";
import { clientIp, rateLimit } from "@/lib/ai/rate-limit";

export async function POST(
  req: Request,
  context: { params: Promise<{ secureToken: string }> }
) {
  const { secureToken } = await context.params;
  const cleanToken = (secureToken || "").trim();
  if (!cleanToken) {
    return NextResponse.json({ error: "Token is required" }, { status: 400 });
  }
  if (!(await rateLimit(`pay-verify:${clientIp(req)}:${cleanToken}`, 12, 60_000))) {
    return NextResponse.json(
      { error: "Too many verification requests. Please wait a minute and try again." },
      { status: 429 }
    );
  }

  const data = await getPaymentRequestByToken(cleanToken);
  if (!data) {
    return NextResponse.json({ error: "Payment request not found" }, { status: 404 });
  }

  const reqRow = data.request as typeof data.request & { verification_started_at?: string | null };
  if (reqRow.verification_started_at) {
    return NextResponse.json(
      { ok: true, verificationStartedAt: reqRow.verification_started_at },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const nowIso = new Date().toISOString();
  try {
    const { data: updated } = await supabaseAdmin
      .from("engagement_payment_requests")
      .update({ verification_started_at: nowIso })
      .eq("id", reqRow.id)
      .is("verification_started_at", null)
      .select("verification_started_at")
      .maybeSingle();

    return NextResponse.json(
      { ok: true, verificationStartedAt: updated?.verification_started_at ?? nowIso },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { ok: true, verificationStartedAt: nowIso },
      { headers: { "Cache-Control": "no-store" } }
    );
  }
}
