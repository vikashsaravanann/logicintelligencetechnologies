/** Money that has arrived is never lost: not when the database is briefly away, and not when the server stops half-way. */
require.cache[require.resolve("server-only")] = { id: "server-only", filename: "server-only", loaded: true, exports: {} } as unknown as NodeJS.Module;
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { beforeEach, describe, it } from "node:test";
import { fakeAdmin, type Tables } from "../fixtures/fake-supabase";

process.env.CASHFREE_APP_ID = "app";
process.env.CASHFREE_SECRET_KEY = "cfsk_ma_test_unit";
process.env.CRON_SECRET = "c".repeat(40);

const db: Tables = {};
const failing = new Set<string>();
const calls = { engagements: 0, clientEmails: 0, alerts: [] as string[], opened: 0 };
const stub = (path: string, exports: Record<string, unknown>) => { const id = require.resolve(path); require.cache[id] = { id, filename: id, loaded: true, exports } as unknown as NodeJS.Module; };
const storage = { from: () => ({ upload: async () => ({ data: {}, error: null }) }) };
stub("../../src/lib/supabase/admin", { supabaseAdmin: { ...fakeAdmin(db, { failing, unique: { cashfree_webhook_events: "event_key" } }), storage } });
stub("../../src/lib/ops/failure", { recordFailure: async (area: string) => { calls.alerts.push(area); } });
stub("../../src/lib/ops/metrics", { recordApiMetric: async () => undefined });
stub("../../src/lib/email/send-email", { sendEmail: async (mail: { templateKey: string }) => { if (mail.templateKey === "order-paid") calls.clientEmails++; return { success: true }; } });
stub("../../src/lib/omnichannel/founder", { notifyFounder: async () => undefined });
stub("../../src/lib/google/drive", { archivePaymentDocs: async () => undefined });
stub("../../src/lib/engagements/db", {
  createEngagement: async () => { calls.engagements++; const engagement = { id: "eng", engagement_ref: "LIT-ENG-1", metadata: {} }; (db.client_engagements ??= []).push(engagement); return { success: true, engagement }; },
});

const ORDER = "LIT-ORD-20261225-ABCDEFGH";
const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
const order = (more: Record<string, unknown> = {}) => ({
  id: "o1", order_reference: ORDER, purpose: "service_starter", item_name: "Starter Website", status: "active", cashfree_order_id: ORDER, base_paise: 899_900, gst_paise: 0, total_paise: 899_900, currency: "INR",
  customer_name: "Asha Kumar", customer_email: "asha@example.com", customer_phone: "9876543210", company_name: null, billing: {}, requirements: {}, item_options: {}, gstin: null, engagement_id: null, fulfilled_at: null, fulfilment_error: null, created_at: ago(30), paid_at: null, ...more,
});
let atCashfree: string | null = "PAID";
globalThis.fetch = (async (url: string, init?: RequestInit) => {
  if (init?.method === "POST") calls.opened++;
  else if (!atCashfree) return new Response("{}", { status: 502 });
  const reply = url.endsWith("/payments")
    ? [{ cf_payment_id: 77, order_id: ORDER, payment_status: "SUCCESS", payment_amount: 8999, payment_currency: "INR", payment_time: ago(20), payment_group: "upi" }]
    : { cf_order_id: 5, order_id: ORDER, order_amount: 8999, order_currency: "INR", order_status: atCashfree ?? "ACTIVE", payment_session_id: "s" };
  return new Response(JSON.stringify(reply), { status: 200, headers: { "content-type": "application/json" } });
}) as typeof fetch;

const webhook = async (orderId = ORDER, paymentId = 77) => {
  const { POST } = await import("../../src/app/api/webhooks/cashfree/route");
  const { NextRequest } = await import("next/server");
  const body = JSON.stringify({ type: "PAYMENT_SUCCESS_WEBHOOK", data: { order: { order_id: orderId }, payment: { cf_payment_id: paymentId } } });
  const at = String(Date.now());
  const signature = crypto.createHmac("sha256", process.env.CASHFREE_SECRET_KEY!).update(at + body).digest("base64");
  return POST(new NextRequest("https://lit.test/api/webhooks/cashfree", { method: "POST", body, headers: { "x-webhook-signature": signature, "x-webhook-timestamp": at } }));
};
const nightly = async () => {
  const { GET } = await import("../../src/app/api/cron/cashfree-reconcile/route");
  return (await GET(new Request("https://lit.test/api/cron/cashfree-reconcile", { headers: { authorization: `Bearer ${process.env.CRON_SECRET}` } }))).json();
};

describe("payments are never lost", () => {
  beforeEach(() => {
    failing.clear();
    for (const table of Object.keys(db)) delete db[table];
    Object.assign(calls, { engagements: 0, clientEmails: 0, alerts: [], opened: 0 });
    atCashfree = "PAID";
  });

  it("asks Cashfree to report again when the orders cannot be read", async () => {
    db.payment_orders = [order()];
    failing.add("payment_orders");
    assert.equal((await webhook()).status, 500);
    assert.ok(!db.cashfree_webhook_events[0].processed_at, "the report stays open");
    failing.clear();
    assert.equal((await webhook()).status, 200);
    assert.equal(db.payment_orders[0].status, "paid");
  });

  it("asks Cashfree to report again when 'paid' cannot be saved, instead of calling it done", async () => {
    db.payment_orders = [order()];
    failing.add("payment_orders:update");
    assert.equal((await webhook()).status, 500);
    assert.equal(db.payment_orders[0].status, "active");
    assert.equal(calls.clientEmails, 0);
  });

  it("finds a payment made after a failed attempt, even if its report was lost", async () => {
    db.payment_orders = [order({ status: "failed" })];
    assert.equal((await nightly()).paid, 1);
    assert.equal(db.payment_orders[0].status, "paid");
    assert.ok(db.payment_orders[0].fulfilled_at);
  });

  it("finishes a paid order whose follow-up was cut off, and creates the project only once", async () => {
    db.client_engagements = [{ id: "eng", engagement_ref: "LIT-ENG-1", metadata: {} }];
    db.payment_orders = [order({ status: "paid", paid_at: ago(40), engagement_id: "eng" })];
    assert.equal((await nightly()).refulfilled, 1);
    assert.equal(calls.engagements, 0);
    assert.equal((db.client_engagements[0].metadata as { paid_in_full?: boolean }).paid_in_full, true);
    assert.equal(calls.clientEmails, 1);
    assert.equal((await nightly()).refulfilled, 0, "nothing is left to do");
  });

  it("sends the invoice even when it cannot be filed, and files it later", async () => {
    db.payment_orders = [order()];
    failing.add("financial_documents");
    await webhook();
    assert.equal(calls.clientEmails, 1);
    assert.match(String(db.payment_orders[0].fulfilment_error), /not filed/);
    assert.ok(!db.payment_orders[0].fulfilled_at);
    failing.clear();
    Object.assign(db.payment_orders[0], { paid_at: ago(40) });
    assert.equal((await nightly()).refulfilled, 1);
    assert.equal(calls.engagements, 1);
    assert.equal(db.financial_documents.length, 2);
  });

  it("never opens a second payment for an order that is already paid at Cashfree", async () => {
    const { ensureCashfreeCheckout } = await import("../../src/lib/payments/checkout");
    db.payment_orders = [order({ payment_session_id: "s", status: "failed" })];
    await assert.rejects(ensureCashfreeCheckout(db.payment_orders[0] as never), /already paid/);
    assert.equal(calls.opened, 0);
    assert.equal(db.payment_orders[0].status, "paid", "the payment is recorded at the same time");
  });

  it("opens no new payment while Cashfree does not say what happened to the last one", async () => {
    const { ensureCashfreeCheckout } = await import("../../src/lib/payments/checkout");
    db.payment_orders = [order({ payment_session_id: "s" })];
    atCashfree = null;
    await assert.rejects(ensureCashfreeCheckout(db.payment_orders[0] as never));
    assert.equal(calls.opened, 0);
  });

  it("does not open the payment window when the Cashfree order number cannot be saved", async () => {
    const { ensureCashfreeCheckout } = await import("../../src/lib/payments/checkout");
    db.payment_orders = [order({ cashfree_order_id: null, status: "created" })];
    failing.add("payment_orders:update");
    await assert.rejects(ensureCashfreeCheckout(db.payment_orders[0] as never), /database/i);
  });

  it("matches a payment that arrives for an earlier attempt", async () => {
    db.payment_orders = [order({ cashfree_order_id: `${ORDER}-RNEWER1` })];
    assert.equal((await webhook(ORDER)).status, 200);
    assert.equal(db.payment_orders[0].status, "paid");
    assert.equal(db.payment_orders[0].cashfree_order_id, ORDER);
  });

  it("reports a second payment for the same order, so that it can be refunded", async () => {
    db.payment_orders = [order({ status: "paid", cashfree_payment_id: "77", fulfilled_at: ago(5) })];
    await webhook(ORDER, 77);
    assert.deepEqual(calls.alerts, []);
    delete db.cashfree_webhook_events;
    await webhook(ORDER, 88);
    assert.deepEqual(calls.alerts, ["Second payment for one order"]);
  });
});
