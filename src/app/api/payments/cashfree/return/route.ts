import { NextRequest, NextResponse } from "next/server";
import { clientIp, rateLimit } from "@/lib/ai/rate-limit";
import { getOrderByReference, settleCashfreePayment } from "@/lib/payments/checkout";
import { recordFailure } from "@/lib/ops/failure";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function back(request: NextRequest, reference: string | null, status: string) {
  const path = reference ? `/pay/${reference}?status=${status}` : "/pricing";
  return NextResponse.redirect(new URL(path, request.url), { status: 303, headers: { "Cache-Control": "no-store" } });
}

/**
 * Cashfree sends the customer's browser here after the attempt. Nothing in the
 * request is trusted: settlement re-reads the order from Cashfree. The webhook
 * is the safety net if the customer never comes back.
 */
export async function GET(request: NextRequest) {
  const reference = request.nextUrl.searchParams.get("ref");
  const order = reference ? await getOrderByReference(reference).catch(() => "unreadable" as const) : null;
  if (order === "unreadable") return back(request, reference, "processing");
  if (!order) return back(request, null, "unverified");

  if (!(await rateLimit(`cf-return:${clientIp(request)}`, 30, 5 * 60_000))) {
    return back(request, order.order_reference, "processing");
  }

  try {
    const { outcome } = await settleCashfreePayment(order);
    const status = outcome === "already_paid" ? "paid" : outcome;
    // A paid Logic Super Intelligence plan goes straight to the app, where the "unlocked" celebration plays.
    if (status === "paid" && order.purpose === "logic_plan") {
      return NextResponse.redirect(new URL("/logic/new?activated=1", request.url), { status: 303, headers: { "Cache-Control": "no-store" } });
    }
    if (status === "paid" && order.purpose === "wallet_topup") {
      return NextResponse.redirect(new URL("/console/billing/add-funds?added=1", request.url), { status: 303, headers: { "Cache-Control": "no-store" } });
    }
    const token = (order.item_options as { orderToken?: string } | null)?.orderToken;
    if (token) return NextResponse.redirect(new URL(`/order/${token}`, request.url), { status: 303, headers: { "Cache-Control": "no-store" } });
    return back(request, order.order_reference, status);
  } catch (err) {
    console.error("[cashfree-return] settle failed:", order.order_reference, err);
    await recordFailure("Online payment return", `${order.order_reference}: ${err instanceof Error ? err.message : String(err)}`);
    return back(request, order.order_reference, "processing");
  }
}
