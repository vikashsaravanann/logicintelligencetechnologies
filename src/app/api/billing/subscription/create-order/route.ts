import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSignedInUser } from "@/lib/logic/server";
import { clientIp, rateLimit } from "@/lib/ai/rate-limit";
import { CashfreeApiError, PaymentProviderUnavailableError } from "@/lib/payments/cashfree";
import { CheckoutError, startCheckout } from "@/lib/payments/start-checkout";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const InAppOrderSchema = z.object({
  planId: z.enum(["plus", "pro", "max"]),
  name: z.string().trim().min(2, "Please confirm your full name").max(100),
  phone: z
    .string()
    .trim()
    .min(10, "Please enter a valid 10-digit phone number for Cashfree checkout")
    .max(20)
    .regex(/^[+0-9 ()-]+$/, "Please enter a valid phone number"),
  gstin: z.string().trim().max(15).optional().or(z.literal("")),
});

/**
 * Pure In-App Subscription Order Endpoint:
 * Uses authenticated Supabase account email + server-side catalog pricing (never client price).
 */
export async function POST(req: NextRequest) {
  const user = await getSignedInUser();
  if (!user || !user.email) {
    return NextResponse.json({ ok: false, error: "Please sign in to upgrade your plan." }, { status: 401 });
  }

  const ip = clientIp(req);
  if (!(await rateLimit(`inapp_sub:${user.id}`, 12, 15 * 60_000))) {
    return NextResponse.json({ ok: false, error: "Too many checkout attempts. Please wait a few minutes." }, { status: 429 });
  }

  const parsed = InAppOrderSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Invalid billing details" }, { status: 422 });
  }

  try {
    const result = await startCheckout({
      purpose: "logic_plan",
      slug: parsed.data.planId,
      customer: {
        name: parsed.data.name,
        email: user.email,
        phone: parsed.data.phone,
        gstin: parsed.data.gstin || "",
      },
      billing: {},
      requirements: {},
      ip,
      userId: user.id,
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    if (err instanceof CheckoutError) return NextResponse.json({ ok: false, error: err.message }, { status: err.status });
    if (err instanceof PaymentProviderUnavailableError) return NextResponse.json({ ok: false, error: err.message }, { status: 503 });
    if (err instanceof CashfreeApiError) {
      return NextResponse.json({ ok: false, error: "Could not start payment with Logic Intelligence Technologies. Please check your phone number." }, { status: 400 });
    }
    return NextResponse.json({ ok: false, error: "Could not start subscription checkout right now." }, { status: 500 });
  }
}
