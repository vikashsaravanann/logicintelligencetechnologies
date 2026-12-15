import { getSignedInUserId } from "@/lib/auth/session";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { clientIp, rateLimit } from "@/lib/ai/rate-limit";
import { PaymentProviderUnavailableError, CashfreeApiError } from "@/lib/payments/cashfree";
import {
  billingSchema,
  CheckoutError,
  maintenanceAddonSchema,
  customerSchema,
  requirementsSchema,
  startCheckout,
} from "@/lib/payments/start-checkout";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bodySchema = z.object({
  purpose: z.enum([
    "service_starter",
    "maintenance",
    "agent_plan",
    "voice_plan",
    "chatbot_channel",
    "healthcare_plan",
    "quotation_milestone",
    "logic_plan",
  ]),
  slug: z.string().trim().min(1).max(80),
  tier: z.enum(["essential", "growth", "priority"]).optional(),
  cycle: z.enum(["monthly", "annual"]).optional(),
  paymentToken: z.string().trim().max(200).optional(),
  maintenanceAddon: maintenanceAddonSchema.optional(),
  customer: customerSchema,
  billing: billingSchema,
  requirements: requirementsSchema,
  acceptTerms: z.literal(true, { message: "Please accept the terms to continue" }),
});

/**
 * Start an online payment. The amount is never read from the request: it is
 * looked up on the server from the catalogue (or the quotation record).
 * The ₹49 consultation starts from /api/booking, which also stores the slot.
 */
export async function POST(req: NextRequest) {
  const ip = clientIp(req);
  if (!(await rateLimit(`checkout:${ip}`, 10, 15 * 60_000))) {
    return NextResponse.json({ ok: false, error: "Too many attempts. Please wait a few minutes." }, { status: 429 });
  }

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Please check the form." }, { status: 400 });
  }

  try {
    const userId = await getSignedInUserId();
    const result = await startCheckout({ ...parsed.data, ip, userId });
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    if (err instanceof CheckoutError) return NextResponse.json({ ok: false, error: err.message }, { status: err.status });
    if (err instanceof PaymentProviderUnavailableError) return NextResponse.json({ ok: false, error: err.message }, { status: 503 });
    if (err instanceof CashfreeApiError) {
      console.error("[checkout] Cashfree rejected order:", err.statusCode, err.code, err.message);
      return NextResponse.json({ ok: false, error: "The payment could not be started. Please check your phone number and email." }, { status: 400 });
    }
    console.error("[checkout] failed:", err);
    return NextResponse.json({ ok: false, error: "The payment could not be started. Please try again." }, { status: 500 });
  }
}
