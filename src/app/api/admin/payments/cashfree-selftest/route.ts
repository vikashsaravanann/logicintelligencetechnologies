import { NextResponse } from "next/server";
import { requireCapabilityApi } from "@/lib/auth/session";
import { runCheckoutSelfTest } from "@/lib/payments/cashfree";
import { siteUrl } from "@/lib/payments/checkout";

export const dynamic = "force-dynamic";

/**
 * Admin-only check that Cashfree keys, mode and network work: creates one
 * unpaid ₹1 order and reads it back. Nothing is charged.
 */
export async function POST(req: Request) {
  const auth = await requireCapabilityApi(req, "payment.verify");
  if (!auth.ok) return NextResponse.json({ ok: false, error: auth.message }, { status: auth.status });
  const result = await runCheckoutSelfTest(siteUrl());
  return NextResponse.json(result, { status: result.ok ? 200 : 502 });
}
