/**
 * Cashfree Payment Gateway client (REST API, no SDK).
 *
 * Ported from the CSC Circle implementation that is live in production.
 * Money rule: Cashfree takes decimal RUPEES ("799.00"); everything LIT stores
 * is integer PAISE. paiseToRupees / rupeesToPaise are the only converters.
 */

import "server-only";
import crypto from "crypto";
import { canAttemptCircuit, recordCircuitFailure, recordCircuitSuccess } from "@/lib/ai/circuit-breaker";

const API_VERSION = "2025-01-01";
const BREAKER_KEY = "cashfree";

export type CashfreeMode = "sandbox" | "production";

function appId(): string | undefined {
  return process.env.CASHFREE_APP_ID?.trim() || undefined;
}

function secretKey(): string | undefined {
  return process.env.CASHFREE_SECRET_KEY?.trim() || undefined;
}

/** CASHFREE_ENV wins; otherwise live secrets contain "_prod_"; anything unclear is sandbox. */
export function getCashfreeMode(): CashfreeMode {
  const explicit = process.env.CASHFREE_ENV?.trim().toLowerCase();
  if (explicit === "production" || explicit === "sandbox") return explicit;
  return secretKey()?.includes("_prod_") ? "production" : "sandbox";
}

function apiBase(): string {
  return getCashfreeMode() === "production" ? "https://api.cashfree.com/pg" : "https://sandbox.cashfree.com/pg";
}

export function isCashfreeConfigured(): boolean {
  return !!(appId() && secretKey());
}

export class PaymentProviderUnavailableError extends Error {
  constructor() {
    super("The payment provider is not responding right now. Please try again in a minute.");
    this.name = "PaymentProviderUnavailableError";
  }
}

export class CashfreeApiError extends Error {
  constructor(message: string, readonly statusCode: number, readonly code?: string) {
    super(message);
    this.name = "CashfreeApiError";
  }
}

async function request<T>(method: "GET" | "POST", path: string, body?: unknown): Promise<T> {
  const id = appId();
  const secret = secretKey();
  if (!id || !secret) {
    throw new Error("Online payment is not set up. Set CASHFREE_APP_ID and CASHFREE_SECRET_KEY.");
  }
  if (!canAttemptCircuit(BREAKER_KEY)) throw new PaymentProviderUnavailableError();

  let res: Response;
  try {
    res = await fetch(`${apiBase()}${path}`, {
      method,
      headers: {
        "x-client-id": id,
        "x-client-secret": secret,
        "x-api-version": API_VERSION,
        accept: "application/json",
        ...(body ? { "content-type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    // Network error or timeout: the provider is unreachable.
    recordCircuitFailure(BREAKER_KEY);
    throw new PaymentProviderUnavailableError();
  }

  const data = (await res.json().catch(() => ({}))) as { message?: string; code?: string };
  if (res.status >= 500) {
    recordCircuitFailure(BREAKER_KEY);
    throw new PaymentProviderUnavailableError();
  }
  // A 4xx means the provider is up and our request (or the order) was the problem.
  recordCircuitSuccess(BREAKER_KEY);
  if (!res.ok) {
    throw new CashfreeApiError(data.message || `Payment request failed (${res.status})`, res.status, data.code);
  }
  return data as T;
}

// ---------------------------------------------------------------------------
// Orders and payments
// ---------------------------------------------------------------------------

export interface CashfreeOrder {
  cf_order_id: string | number;
  order_id: string;
  order_amount: number;
  order_currency: string;
  order_status: "ACTIVE" | "PAID" | "EXPIRED" | "TERMINATED" | "TERMINATION_REQUESTED";
  payment_session_id: string;
  order_expiry_time?: string;
}

export interface CreateCashfreeOrderInput {
  orderId: string;
  amountPaise: number;
  customer: { id: string; name: string; email: string; phone: string };
  returnUrl: string;
  notifyUrl: string;
  expiresAt: Date;
  note: string;
  tags?: Record<string, string>;
}

/** Cashfree wants a bare 10-digit Indian number, or a "+" number for other countries. */
export function cashfreePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) return digits;
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return raw.trim().startsWith("+") ? `+${digits}` : digits;
}

/** customer_id allows only letters, digits, "_" and "-". */
export function cashfreeCustomerId(seed: string): string {
  return `lit_${crypto.createHash("sha256").update(seed.trim().toLowerCase()).digest("hex").slice(0, 24)}`;
}

export async function createCashfreeOrder(input: CreateCashfreeOrderInput): Promise<CashfreeOrder> {
  const minimumExpiry = Date.now() + 20 * 60_000;
  const maximumExpiry = Date.now() + 29 * 86_400_000;
  const expiry = new Date(Math.min(Math.max(input.expiresAt.getTime(), minimumExpiry), maximumExpiry));

  return request<CashfreeOrder>("POST", "/orders", {
    order_id: input.orderId,
    order_amount: paiseToRupees(input.amountPaise),
    order_currency: "INR",
    customer_details: {
      customer_id: input.customer.id,
      customer_name: input.customer.name.slice(0, 100),
      customer_email: input.customer.email,
      customer_phone: cashfreePhone(input.customer.phone),
    },
    order_meta: { return_url: input.returnUrl, notify_url: input.notifyUrl },
    order_expiry_time: expiry.toISOString(),
    order_note: input.note.slice(0, 200),
    order_tags: input.tags,
  });
}

export function fetchCashfreeOrder(orderId: string): Promise<CashfreeOrder> {
  return request<CashfreeOrder>("GET", `/orders/${encodeURIComponent(orderId)}`);
}

export interface CashfreePayment {
  cf_payment_id: string | number;
  order_id: string;
  payment_status: "SUCCESS" | "NOT_ATTEMPTED" | "FAILED" | "USER_DROPPED" | "VOID" | "CANCELLED" | "PENDING";
  payment_amount: number;
  payment_currency: string;
  payment_message?: string;
  payment_time?: string;
  payment_completion_time?: string;
  bank_reference?: string;
  payment_group?: string;
  payment_method?: { card?: { card_network?: string | null; card_type?: string | null } | null } | null;
}

export async function fetchCashfreePayments(orderId: string): Promise<CashfreePayment[]> {
  const rows = await request<CashfreePayment[] | { data?: CashfreePayment[] }>(
    "GET",
    `/orders/${encodeURIComponent(orderId)}/payments`
  );
  return Array.isArray(rows) ? rows : rows.data ?? [];
}

// ---------------------------------------------------------------------------
// Admin self-test: creates an unpaid ₹1 order and reads it back. No money moves.
// ---------------------------------------------------------------------------

export interface CheckoutSelfTestResult {
  ok: boolean;
  mode: CashfreeMode;
  keyConfigured: boolean;
  orderCreated: boolean;
  orderReadBack: boolean;
  orderId?: string;
  status?: string;
  error?: string;
}

export async function runCheckoutSelfTest(siteUrl: string): Promise<CheckoutSelfTestResult> {
  const base: CheckoutSelfTestResult = {
    ok: false,
    mode: getCashfreeMode(),
    keyConfigured: isCashfreeConfigured(),
    orderCreated: false,
    orderReadBack: false,
  };
  if (!base.keyConfigured) return { ...base, error: "The payment keys are not set in this environment." };

  try {
    const orderId = `selftest_${Date.now()}`;
    const created = await createCashfreeOrder({
      orderId,
      amountPaise: 100,
      customer: { id: cashfreeCustomerId("selftest"), name: "Self Test", email: "selftest@example.com", phone: "9999999999" },
      returnUrl: `${siteUrl}/pricing`,
      notifyUrl: `${siteUrl}/api/webhooks/cashfree`,
      expiresAt: new Date(Date.now() + 30 * 60_000),
      note: "LIT admin checkout self-test (never paid)",
      tags: { purpose: "admin_self_test" },
    });
    const readBack = await fetchCashfreeOrder(orderId);
    const matches =
      readBack.order_id === created.order_id &&
      rupeesToPaise(Number(readBack.order_amount)) === 100 &&
      readBack.order_currency === "INR";
    return {
      ...base,
      ok: matches,
      orderCreated: true,
      orderReadBack: matches,
      orderId: created.order_id,
      status: readBack.order_status,
      error: matches ? undefined : "The order read back from the payment service did not match.",
    };
  } catch (err) {
    return { ...base, error: err instanceof Error ? err.message : "The payment service rejected the request." };
  }
}

// ---------------------------------------------------------------------------
// Webhook verification: base64(HMAC-SHA256(secret, timestamp + rawBody))
// ---------------------------------------------------------------------------

export function verifyWebhookSignature(rawBody: string, timestamp: string, signature: string): boolean {
  const secret = secretKey();
  if (!secret || !timestamp || !signature) return false;
  const expected = crypto.createHmac("sha256", secret).update(timestamp + rawBody).digest("base64");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export interface CashfreeWebhookPayload {
  type?: string;
  event_time?: string;
  data?: {
    order?: { order_id?: string; order_amount?: number; order_currency?: string };
    payment?: { cf_payment_id?: string | number; payment_status?: string; payment_amount?: number; payment_group?: string };
    test_object?: unknown;
  };
}

export function rupeesToPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

export function paiseToRupees(paise: number): number {
  return Math.round(paise) / 100;
}
