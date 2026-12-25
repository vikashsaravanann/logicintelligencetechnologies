import { NextRequest, NextResponse } from "next/server";
import { getSignedInUser, usageLimitsFor } from "@/lib/logic/server";
import { getOrderByReference, settleCashfreePayment } from "@/lib/payments/checkout";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Immediate in-app settlement check after Cashfree Checkout closes or returns.
 * Authoritatively verifies payment status with Cashfree API before unlocking plan tier.
 */
export async function GET(req: NextRequest) {
  const user = await getSignedInUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Sign in required" }, { status: 401 });
  }

  const ref = req.nextUrl.searchParams.get("ref") ?? "";
  const order = ref ? await getOrderByReference(ref).catch(() => "unreadable" as const) : null;
  if (order === "unreadable") return NextResponse.json({ ok: false, outcome: "processing", paid: false }, { status: 202 });
  if (!order) {
    return NextResponse.json({ ok: false, error: "Order not found" }, { status: 404 });
  }

  const orderUserId = (order.item_options as { userId?: string } | null)?.userId;
  const emailMatch = user.email && order.customer_email.toLowerCase() === user.email.toLowerCase();
  if (orderUserId !== user.id && !emailMatch) {
    return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
  }

  try {
    const { outcome } = await settleCashfreePayment(order);
    const paid = outcome === "paid" || outcome === "already_paid";
    const usage = paid ? await usageLimitsFor(user) : null;
    return NextResponse.json({
      ok: true,
      outcome,
      paid,
      planId: usage?.planId ?? null,
      planName: usage?.planName ?? null,
      usage,
    });
  } catch {
    return NextResponse.json({ ok: false, outcome: "processing", paid: false }, { status: 202 });
  }
}
