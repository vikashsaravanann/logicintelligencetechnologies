/**
 * LIT online checkout: create → pay at Cashfree → settle → fulfil.
 *
 * Trust rules
 * - The amount always comes from the server-side catalogue or the quotation
 *   record, never from the browser.
 * - An order is marked paid only after Cashfree itself reports the order PAID
 *   with a successful payment for the exact amount in INR. The browser return
 *   URL is only a hint to go and check.
 */

import { paymentMethodLabel } from "./method-label";
import "server-only";
import crypto from "crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";
import { recordFailure } from "@/lib/ops/failure";
import type { PurchasePurpose } from "@/config/catalog";
import {
  CashfreeApiError,
  cashfreeCustomerId,
  createCashfreeOrder,
  fetchCashfreeOrder,
  fetchCashfreePayments,
  rupeesToPaise,
  type CashfreePayment,
} from "./cashfree";

export type PaymentOrderStatus = "created" | "active" | "paid" | "failed" | "expired" | "review" | "cancelled";

export interface PaymentOrderRow {
  id: string;
  order_reference: string;
  purpose: PurchasePurpose;
  item_slug: string;
  item_name: string;
  item_options: Record<string, unknown>;
  base_paise: number;
  gst_paise: number;
  total_paise: number;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  company_name: string | null;
  gstin: string | null;
  billing: Record<string, unknown>;
  requirements: Record<string, unknown>;
  status: PaymentOrderStatus;
  cashfree_order_id: string | null;
  cashfree_payment_id: string | null;
  payment_session_id: string | null;
  payment_method: string | null;
  paid_at: string | null;
  failure_reason: string | null;
  fulfilled_at: string | null;
  fulfilment_error: string | null;
  client_id: string | null;
  booking_id: string | null;
  engagement_id: string | null;
  quotation_id: string | null;
  payment_request_id: string | null;
  invoice_id: string | null;
  receipt_id: string | null;
  created_at: string;
}

export function siteUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "https://www.logicintelligencetechnologies.in"
  ).replace(/\/$/, "");
}

export function newOrderReference(): string {
  const d = new Date();
  const ymd = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, "0")}${String(d.getUTCDate()).padStart(2, "0")}`;
  return `LIT-ORD-${ymd}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
}

export interface CreatePaymentOrderInput {
  purpose: PurchasePurpose;
  itemSlug: string;
  itemName: string;
  itemOptions?: Record<string, unknown>;
  basePaise: number;
  gstPaise: number;
  totalPaise: number;
  customer: { name: string; email: string; phone: string; company?: string; gstin?: string };
  billing?: Record<string, unknown>;
  requirements?: Record<string, unknown>;
  links?: { bookingId?: string; quotationId?: string; paymentRequestId?: string; engagementId?: string; clientId?: string };
  ipHash?: string;
}

export async function createPaymentOrder(input: CreatePaymentOrderInput): Promise<PaymentOrderRow> {
  const { data, error } = await supabaseAdmin
    .from("payment_orders")
    .insert({
      order_reference: newOrderReference(),
      purpose: input.purpose,
      item_slug: input.itemSlug,
      item_name: input.itemName,
      item_options: input.itemOptions ?? {},
      base_paise: input.basePaise,
      gst_paise: input.gstPaise,
      total_paise: input.totalPaise,
      customer_name: input.customer.name,
      customer_email: input.customer.email.toLowerCase(),
      customer_phone: input.customer.phone,
      company_name: input.customer.company || null,
      gstin: input.customer.gstin ? input.customer.gstin.toUpperCase() : null,
      billing: input.billing ?? {},
      requirements: input.requirements ?? {},
      booking_id: input.links?.bookingId ?? null,
      quotation_id: input.links?.quotationId ?? null,
      payment_request_id: input.links?.paymentRequestId ?? null,
      engagement_id: input.links?.engagementId ?? null,
      client_id: input.links?.clientId ?? null,
      ip_hash: input.ipHash ?? null,
    })
    .select("*")
    .single();
  if (error || !data) throw new Error(`Could not record the order: ${error?.message ?? "unknown error"}`);
  return data as PaymentOrderRow;
}

export async function getOrderByReference(reference: string): Promise<PaymentOrderRow | null> {
  if (!/^LIT-ORD-[A-Z0-9-]{6,40}$/.test(reference)) return null;
  return (await must(supabaseAdmin.from("payment_orders").select("*").eq("order_reference", reference).maybeSingle())) as PaymentOrderRow | null;
}

export class AlreadyPaidError extends Error {
  constructor() {
    super("This order is already paid.");
    this.name = "AlreadyPaidError";
  }
}

/** Cancelled in Admin: nobody can pay it any more. */
export class CancelledOrderError extends Error {
  constructor() {
    super("This payment was cancelled. Please ask us for a new link.");
    this.name = "CancelledOrderError";
  }
}

/** Create (or reuse) the Cashfree order and return its payment session id. */
export async function ensureCashfreeCheckout(order: PaymentOrderRow): Promise<{ paymentSessionId: string }> {
  if (order.status === "paid" || order.paid_at) throw new AlreadyPaidError();
  if (order.status === "cancelled") throw new CancelledOrderError();

  // Reuse a live session when the order was already created at Cashfree.
  if (order.cashfree_order_id && order.payment_session_id) {
    // Only an order that Cashfree does not know may be replaced. While its state is unclear, a second payment could be taken.
    const existing = await fetchCashfreeOrder(order.cashfree_order_id).catch((err: unknown) => {
      if (err instanceof CashfreeApiError && err.statusCode === 404) return null;
      throw err;
    });
    if (existing?.order_status === "ACTIVE") return { paymentSessionId: existing.payment_session_id };
    if (existing?.order_status === "PAID") {
      await settleCashfreePayment(order);
      throw new AlreadyPaidError();
    }
  }

  // Cashfree order ids are single use, so a retry after expiry gets a suffix.
  const attempt = order.cashfree_order_id ? `${order.order_reference}-R${Date.now().toString(36).toUpperCase()}` : order.order_reference;
  const base = siteUrl();
  const cf = await createCashfreeOrder({
    orderId: attempt,
    amountPaise: order.total_paise,
    customer: {
      id: cashfreeCustomerId(order.customer_email),
      name: order.customer_name,
      email: order.customer_email,
      phone: order.customer_phone,
    },
    returnUrl: `${base}/api/payments/cashfree/return?ref=${encodeURIComponent(order.order_reference)}`,
    notifyUrl: `${base}/api/webhooks/cashfree`,
    expiresAt: new Date(Date.now() + 60 * 60_000),
    note: `Logic Intelligence Technologies — ${order.item_name}`,
    tags: { purpose: order.purpose, reference: order.order_reference },
  });

  // Saved before the payment window opens: without this number a payment could not be matched to its order.
  await must(supabaseAdmin
    .from("payment_orders")
    .update({ cashfree_order_id: cf.order_id, payment_session_id: cf.payment_session_id, status: "active" })
    .eq("id", order.id)
    .not("status", "in", "(paid,cancelled)"));

  return { paymentSessionId: cf.payment_session_id };
}

/** Throws when the orders cannot be read, so that a payment is never taken for somebody else's. */
export async function findOrderByCashfreeId(cashfreeOrderId: string): Promise<PaymentOrderRow | null> {
  return (await must(supabaseAdmin.from("payment_orders").select("*").eq("cashfree_order_id", cashfreeOrderId).maybeSingle())) as PaymentOrderRow | null;
}

/** The order behind an earlier attempt ("…-R…"), for a payment that arrives after the customer started again. */
export async function findOrderByEarlierAttempt(cashfreeOrderId: string): Promise<PaymentOrderRow | null> {
  const order = await getOrderByReference(cashfreeOrderId.replace(/-R[0-9A-Z]+$/, ""));
  return order ? { ...order, cashfree_order_id: cashfreeOrderId } : null;
}

export type SettleOutcome = "paid" | "already_paid" | "processing" | "failed" | "review";

/**
 * Ask Cashfree what happened and record it. Safe to call many times (return
 * redirect, webhook, admin re-check): only the first successful call moves the
 * order to "paid", and only that call triggers fulfilment.
 */
export async function settleCashfreePayment(order: PaymentOrderRow): Promise<{ outcome: SettleOutcome; order: PaymentOrderRow }> {
  if (order.status === "paid") return { outcome: "already_paid", order };
  // Paid first and cancelled later: the customer has paid, and nothing starts a second time.
  if (order.status === "cancelled" && order.paid_at) return { outcome: "already_paid", order: { ...order, status: "paid" } };
  if (!order.cashfree_order_id) return { outcome: "processing", order };

  const cfOrder = await fetchCashfreeOrder(order.cashfree_order_id);
  const payments = await fetchCashfreePayments(order.cashfree_order_id);
  const success = payments.find((p) => p.payment_status === "SUCCESS");

  if (cfOrder.order_status === "PAID" && success) {
    const amountOk =
      rupeesToPaise(Number(cfOrder.order_amount)) === order.total_paise &&
      rupeesToPaise(Number(success.payment_amount)) === order.total_paise &&
      cfOrder.order_currency === "INR" &&
      (success.payment_currency ?? "INR") === "INR";

    if (!amountOk) {
      await markOrder(order.id, { status: "review", failure_reason: "Paid amount does not match the order total." });
      if (order.status !== "review") await recordFailure("Payment needs a check", `${order.order_reference}: the paid amount does not match the order total.`);
      return { outcome: "review", order: { ...order, status: "review" } };
    }

    // The window was still open when the order was cancelled: nothing starts, and the founder sends the money back.
    if (order.status === "cancelled") {
      await must(supabaseAdmin.from("payment_orders").update({ status: "review", cashfree_payment_id: String(success.cf_payment_id), paid_at: success.payment_completion_time || success.payment_time || new Date().toISOString(), failure_reason: "Paid after it was cancelled. Please send the money back." }).eq("id", order.id).eq("status", "cancelled"));
      await recordFailure("Payment needs a check", `${order.order_reference}: paid after it was cancelled. Please send the money back.`);
      return { outcome: "review", order: { ...order, status: "review" } };
    }

    // Conditional update: only the caller that flips the row wins. If it cannot be saved this throws, and Cashfree reports again.
    const flipped = await must(supabaseAdmin
      .from("payment_orders")
      .update({
        status: "paid",
        cashfree_order_id: order.cashfree_order_id,
        cashfree_payment_id: String(success.cf_payment_id),
        payment_method: paymentMethodLabel(success),
        paid_at: success.payment_completion_time || success.payment_time || new Date().toISOString(),
        failure_reason: null,
      })
      .eq("id", order.id)
      .not("status", "in", "(paid,cancelled)")
      .select("*")
      .maybeSingle());

    if (!flipped) return { outcome: "already_paid", order };

    const paidOrder = flipped as PaymentOrderRow;
    const { fulfilPaidOrder } = await import("./fulfil");
    await fulfilPaidOrder(paidOrder).catch(async (err: unknown) => {
      const message = err instanceof Error ? err.message : String(err);
      console.error("[checkout] fulfilment failed", paidOrder.order_reference, message);
      await supabaseAdmin.from("payment_orders").update({ fulfilment_error: message.slice(0, 500) }).eq("id", paidOrder.id);
    });
    return { outcome: "paid", order: paidOrder };
  }

  // Nothing was paid: it stays cancelled, without an email.
  if (order.status === "cancelled") return { outcome: "failed", order: { ...order, status: "expired" } };

  if (cfOrder.order_status === "EXPIRED" || cfOrder.order_status === "TERMINATED") {
    const reason = "The payment window closed before payment.";
    await markOrder(order.id, { status: "expired", failure_reason: reason });
    await notifyPaymentIncomplete(order, reason);
    return { outcome: "failed", order: { ...order, status: "expired" } };
  }

  const latest = latestAttempt(payments);
  if (latest && ["FAILED", "USER_DROPPED", "CANCELLED", "VOID"].includes(latest.payment_status)) {
    const reason = latest.payment_message?.slice(0, 300) ?? latest.payment_status;
    await markOrder(order.id, { status: "failed", failure_reason: reason });
    await notifyPaymentIncomplete(order, reason);
    return { outcome: "failed", order: { ...order, status: "failed" } };
  }
  return { outcome: "processing", order };
}

function latestAttempt(payments: CashfreePayment[]): CashfreePayment | undefined {
  return [...payments].sort((a, b) => String(b.payment_time ?? "").localeCompare(String(a.payment_time ?? "")))[0];
}

/**
 * Email the client once when a payment fails or expires, with a link to try again.
 * Skipped if the order already recorded a failure (settle runs from both the
 * return URL and the webhook), and never allowed to break settlement.
 */
async function notifyPaymentIncomplete(order: PaymentOrderRow, reason: string): Promise<void> {
  if (order.status === "failed" || order.status === "expired" || order.status === "paid") return;
  try {
    const React = await import("react");
    const { sendEmail } = await import("@/lib/email/send-email");
    const { default: PaymentIncompleteEmail } = await import("@/emails/payment-incomplete-email");
    const { formatPaise } = await import("@/config/catalog");
    const base = siteUrl();
    await sendEmail({
      to: order.customer_email,
      subject: `Your payment for ${order.item_name} did not go through`,
      from: "hello",
      category: "transactional",
      templateKey: "payment-incomplete",
      idempotencyKey: `payment-incomplete:${order.id}`,
      react: React.createElement(PaymentIncompleteEmail, {
        recipientName: order.customer_name,
        orderReference: order.order_reference,
        itemName: order.item_name,
        amount: formatPaise(order.total_paise, { decimals: true }),
        reason,
        resumeUrl: `${base}/pay/${order.order_reference}`,
      }),
    });
  } catch (err) {
    console.error("[checkout] payment-incomplete email failed", order.order_reference, err instanceof Error ? err.message : err);
  }
}

async function markOrder(id: string, patch: Partial<PaymentOrderRow>): Promise<void> {
  await must(supabaseAdmin.from("payment_orders").update(patch).eq("id", id).neq("status", "paid"));
}
