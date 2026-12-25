import { inBackground } from "@/lib/ops/background";
import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { DatabaseError } from "@/lib/supabase/read";
import { isCashfreeConfigured, verifyWebhookSignature, PaymentProviderUnavailableError, type CashfreeWebhookPayload } from "@/lib/payments/cashfree";
import { findOrderByCashfreeId, findOrderByEarlierAttempt, settleCashfreePayment } from "@/lib/payments/checkout";
import { log, requestId } from "@/lib/ops/log";
import { recordApiMetric } from "@/lib/ops/metrics";
import { recordFailure } from "@/lib/ops/failure";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Cashfree server-to-server notifications.
 * 2xx = handled or nothing to do; 5xx = please retry; 400 = bad signature (never stored).
 * The webhook is only a trigger: settlement re-reads the order from Cashfree before anything is marked paid.
 */
export async function POST(request: NextRequest) {
  const started = Date.now();
  const rid = requestId(request);
  if (!isCashfreeConfigured()) {
    log("error", "cashfree_webhook.unconfigured", { request_id: rid });
    return NextResponse.json({ ok: false, error: "Webhook not configured" }, { status: 503 });
  }

  const raw = await request.text();
  const signature = request.headers.get("x-webhook-signature") ?? "";
  const timestamp = request.headers.get("x-webhook-timestamp") ?? "";
  if (!verifyWebhookSignature(raw, timestamp, signature)) {
    return NextResponse.json({ ok: false, error: "Invalid signature" }, { status: 400 });
  }

  let body: CashfreeWebhookPayload;
  try {
    body = JSON.parse(raw) as CashfreeWebhookPayload;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const eventType = body.type ?? "UNKNOWN";
  const cashfreeOrderId = body.data?.order?.order_id ?? null;
  const eventKey = request.headers.get("x-idempotency-key") || crypto.createHash("sha256").update(raw).digest("hex");

  const { error: insertError } = await supabaseAdmin
    .from("cashfree_webhook_events")
    .insert({ event_key: eventKey, event_type: eventType, cashfree_order_id: cashfreeOrderId, payload: body });
  if (insertError) {
    if (insertError.code !== "23505") {
      console.error("[cashfree-webhook] store failed:", insertError.message);
      await recordFailure("Cashfree webhook (store)", insertError.message);
      return NextResponse.json({ ok: false }, { status: 500 });
    }
    const { data: prior } = await supabaseAdmin
      .from("cashfree_webhook_events")
      .select("processed_at, processing_error")
      .eq("event_key", eventKey)
      .maybeSingle();
    if (prior?.processed_at && !prior.processing_error) return NextResponse.json({ ok: true, duplicate: true });
  }

  const markDone = (error?: string) =>
    supabaseAdmin
      .from("cashfree_webhook_events")
      .update({ processed_at: new Date().toISOString(), processing_error: error ?? null })
      .eq("event_key", eventKey);

  const relevant = ["PAYMENT_SUCCESS_WEBHOOK", "PAYMENT_FAILED_WEBHOOK", "PAYMENT_USER_DROPPED_WEBHOOK"];
  if (!relevant.includes(eventType) || !cashfreeOrderId) {
    await markDone();
    return NextResponse.json({ ok: true, ignored: eventType });
  }

  let order;
  try {
    order = await findOrderByCashfreeId(cashfreeOrderId);
    // Only a success counts for an earlier attempt. Its failure must not close the attempt that is open now.
    if (!order && eventType === "PAYMENT_SUCCESS_WEBHOOK") order = await findOrderByEarlierAttempt(cashfreeOrderId);
  } catch (err) {
    // Not the same as an unknown order: Cashfree is asked to report this payment again.
    log("error", "cashfree_webhook.order_unreadable", { request_id: rid, error: err });
    return NextResponse.json({ ok: false }, { status: 500 });
  }
  if (!order) {
    // Not one of ours (for example an admin self-test). Acknowledge so Cashfree stops retrying.
    await markDone("no matching LIT order");
    return NextResponse.json({ ok: true, unmatched: true });
  }

  const paymentId = body.data?.payment?.cf_payment_id;
  if (order.status === "paid" && eventType === "PAYMENT_SUCCESS_WEBHOOK" && paymentId && order.cashfree_payment_id && String(paymentId) !== order.cashfree_payment_id) {
    await recordFailure("Second payment for one order", `${order.order_reference} was already paid. Please refund Cashfree payment ${paymentId}.`);
  }

  try {
    const { outcome } = await settleCashfreePayment(order);
    await markDone(outcome === "review" ? "amount mismatch — needs review" : undefined);
    inBackground(() => recordApiMetric("webhooks.cashfree", true, Date.now() - started));
    log("info", "cashfree_webhook.settled", { request_id: rid, order_ref: order.order_reference, outcome });
    return NextResponse.json({ ok: true, outcome });
  } catch (err) {
    const message = err instanceof Error ? err.message : "settle failed";
    await markDone(message);
    await recordFailure("Cashfree webhook (settle)", `${order.order_reference}: ${message}`);
    inBackground(() => recordApiMetric("webhooks.cashfree", false, Date.now() - started));
    log("error", "cashfree_webhook.settle_failed", { request_id: rid, order_ref: order.order_reference, error: err });
    const retryable = err instanceof PaymentProviderUnavailableError || err instanceof DatabaseError;
    return NextResponse.json({ ok: false, error: message }, { status: retryable ? 500 : 200 });
  }
}
