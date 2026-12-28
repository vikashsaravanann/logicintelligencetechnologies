import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { clientIp, rateLimit } from "@/lib/ai/rate-limit";
import { AlreadyPaidError, CancelledOrderError, ensureCashfreeCheckout, getOrderByReference } from "@/lib/payments/checkout";
import { getCashfreeMode, PaymentProviderUnavailableError } from "@/lib/payments/cashfree";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Restart payment for an existing unpaid order (same amount, new Cashfree session). */
export async function POST(req: NextRequest) {
  if (!(await rateLimit(`checkout-resume:${clientIp(req)}`, 10, 15 * 60_000))) {
    return NextResponse.json({ ok: false, error: "Too many attempts. Please wait a few minutes." }, { status: 429 });
  }
  const parsed = z.object({ reference: z.string().max(60) }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });

  const order = await getOrderByReference(parsed.data.reference).catch(() => "unreadable" as const);
  if (order === "unreadable") return NextResponse.json({ ok: false, error: "The order could not be loaded. Please try again in a minute." }, { status: 503 });
  if (!order) return NextResponse.json({ ok: false, error: "Order not found" }, { status: 404 });
  if (order.status === "paid") return NextResponse.json({ ok: false, error: "This order is already paid." }, { status: 409 });
  if (order.status === "review") return NextResponse.json({ ok: false, error: "This order is being reviewed by our team." }, { status: 409 });

  if (order.status === "cancelled") return NextResponse.json({ ok: false, error: new CancelledOrderError().message }, { status: 410 });

  try {
    const { paymentSessionId } = await ensureCashfreeCheckout(order);
    return NextResponse.json({ ok: true, paymentSessionId, mode: getCashfreeMode() });
  } catch (err) {
    if (err instanceof AlreadyPaidError) return NextResponse.json({ ok: false, error: "We have received your payment. This order is already paid." }, { status: 409 });
    const message = err instanceof PaymentProviderUnavailableError ? err.message : "Could not restart the payment.";
    return NextResponse.json({ ok: false, error: message }, { status: 503 });
  }
}
