import { NextResponse } from "next/server";
import crypto from "crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";
import { isCashfreeConfigured } from "@/lib/payments/cashfree";
import { settleCashfreePayment, type PaymentOrderRow } from "@/lib/payments/checkout";
import { recordFailure } from "@/lib/ops/failure";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 300;

/**
 * Safety net for online payments. Payments are normally confirmed instantly by
 * the Cashfree webhook or the return page. This job catches the rare case where
 * both were missed:
 *  1. Orders that are not paid yet (10 minutes to 3 days old) are re-checked with
 *     Cashfree and settled, also those whose last attempt failed: the customer may
 *     have paid with the next one. Settlement is repeat-safe, so a paid order is
 *     fulfilled exactly once.
 *  2. Paid orders whose follow-up (invoice, emails, portal) failed or was cut off
 *     are finished. Invoice and receipt numbers are fixed per order, and every email
 *     has a fixed key, so nothing is made or sent twice.
 */

function timingEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

const MIN_AGE_MS = 10 * 60 * 1000;
const MAX_AGE_MS = 3 * 24 * 60 * 60 * 1000;
const BATCH = 25;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization") ?? "";
  if (!secret || !authHeader.startsWith("Bearer ") || !timingEqual(authHeader.slice(7), secret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isCashfreeConfigured()) {
    return NextResponse.json({ ok: true, skipped: "cashfree_not_configured" });
  }

  const now = Date.now();
  const summary = { checked: 0, paid: 0, failed: 0, review: 0, stillWaiting: 0, refulfilled: 0, errors: 0 };

  const pending = await must(supabaseAdmin
    .from("payment_orders")
    .select("*")
    .in("status", ["created", "active", "failed"])
    .not("cashfree_order_id", "is", null)
    .lte("created_at", new Date(now - MIN_AGE_MS).toISOString())
    .gte("created_at", new Date(now - MAX_AGE_MS).toISOString())
    .order("created_at", { ascending: true })
    .limit(BATCH));

  for (const row of pending as PaymentOrderRow[]) {
    summary.checked++;
    try {
      const { outcome } = await settleCashfreePayment(row);
      if (outcome === "paid") summary.paid++;
      else if (outcome === "failed") summary.failed++;
      else if (outcome === "review") summary.review++;
      else if (outcome === "processing") summary.stillWaiting++;
    } catch (err) {
      summary.errors++;
      console.error("[cron/cashfree-reconcile] settle failed", row.order_reference, err instanceof Error ? err.message : err);
      await recordFailure("Cashfree nightly reconcile", `${row.order_reference}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  const unfulfilled = await must(supabaseAdmin
    .from("payment_orders")
    .select("*")
    .eq("status", "paid")
    .is("fulfilled_at", null)
    .gte("paid_at", new Date(now - MAX_AGE_MS).toISOString())
    // A younger one may still be in the middle of its follow-up.
    .lte("paid_at", new Date(now - MIN_AGE_MS).toISOString())
    .limit(BATCH));

  if (unfulfilled.length) {
    const { fulfilPaidOrder } = await import("@/lib/payments/fulfil");
    for (const row of unfulfilled as PaymentOrderRow[]) {
      try {
        await fulfilPaidOrder(row);
        summary.refulfilled++;
      } catch (err) {
        summary.errors++;
        const message = err instanceof Error ? err.message : String(err);
        await supabaseAdmin.from("payment_orders").update({ fulfilment_error: message.slice(0, 500) }).eq("id", row.id);
      }
    }
  }

  console.info("[cron/cashfree-reconcile]", JSON.stringify(summary));
  return NextResponse.json({ ok: true, ...summary });
}
