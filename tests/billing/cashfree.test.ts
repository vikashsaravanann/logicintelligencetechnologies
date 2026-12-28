/* eslint-disable @typescript-eslint/no-require-imports */
require.cache[require.resolve("server-only")] = {
  id: require.resolve("server-only"),
  filename: require.resolve("server-only"),
  loaded: true,
  exports: {},
} as unknown as NodeJS.Module;

import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import { paidAmountMatches } from "../../src/lib/payments/amount-check";
const { verifyWebhookSignature, rupeesToPaise, paiseToRupees } = require("../../src/lib/payments/cashfree.ts");
import {
  CONSULTATION_FEE_PAISE,
  PACKAGE_PLANS,
  maintenancePrice,
  SERVICE_COUNT,
  SERVICE_STARTER_PLANS,
  resolveCatalogItem,
  withGst,
} from "../../src/config/catalog.ts";

const SECRET = "cfsk_test_dummy_secret_for_unit_tests";

function sign(timestamp: string, body: string, secret = SECRET) {
  return crypto.createHmac("sha256", secret).update(timestamp + body).digest("base64");
}

test("CF01 webhook signature: a correct HMAC is accepted", () => {
  process.env.CASHFREE_SECRET_KEY = SECRET;
  const body = JSON.stringify({ type: "PAYMENT_SUCCESS_WEBHOOK", data: { order: { order_id: "LIT-ORD-1" } } });
  const ts = "1765700000";
  assert.equal(verifyWebhookSignature(body, ts, sign(ts, body)), true);
});

test("CF02 webhook signature: altered body, wrong secret, wrong timestamp or empty values are rejected", () => {
  process.env.CASHFREE_SECRET_KEY = SECRET;
  const body = '{"amount":4900}';
  const ts = "1765700000";
  const good = sign(ts, body);
  assert.equal(verifyWebhookSignature('{"amount":1}', ts, good), false, "altered body");
  assert.equal(verifyWebhookSignature(body, "1765700001", good), false, "different timestamp");
  assert.equal(verifyWebhookSignature(body, ts, sign(ts, body, "other-secret")), false, "wrong secret");
  assert.equal(verifyWebhookSignature(body, ts, ""), false, "empty signature");
  assert.equal(verifyWebhookSignature(body, "", good), false, "empty timestamp");
});

test("CF03 webhook signature: no secret configured means nothing verifies", () => {
  const saved = process.env.CASHFREE_SECRET_KEY;
  delete process.env.CASHFREE_SECRET_KEY;
  try {
    assert.equal(verifyWebhookSignature("{}", "1", sign("1", "{}")), false);
  } finally {
    process.env.CASHFREE_SECRET_KEY = saved;
  }
});

test("CF04 rupee/paise conversion is exact for common amounts", () => {
  assert.equal(rupeesToPaise(49), 4900);
  assert.equal(rupeesToPaise(1178.82), 117882);
  assert.equal(rupeesToPaise(0.1 + 0.2), 30);
  assert.equal(paiseToRupees(117882), 1178.82);
});

test("CF05 server-side pricing: the ₹49 consultation is GST-inclusive and totals exactly ₹49", () => {
  const item = resolveCatalogItem("consultation", "anything");
  assert.ok(item);
  assert.equal(item.totalPaise, CONSULTATION_FEE_PAISE);
  assert.equal(item.totalPaise, 4900);
  assert.equal(item.basePaise + item.gstPaise, 4900);
});

test("CF06 server-side pricing: all 20 services price at starting price + 18% GST", () => {
  assert.equal(SERVICE_COUNT, 20);
  for (const svc of SERVICE_STARTER_PLANS) {
    const item = resolveCatalogItem("service_starter", svc.slug);
    assert.ok(item, svc.slug);
    assert.deepEqual(
      { basePaise: item.basePaise, gstPaise: item.gstPaise, totalPaise: item.totalPaise },
      withGst(svc.startingPricePaise),
      svc.slug
    );
    assert.ok(item.totalPaise > 0, `${svc.slug} must not be free`);
  }
});

test("CF07 server-side pricing: unknown items and maintenance without a tier are refused", () => {
  assert.equal(resolveCatalogItem("service_starter", "not-a-real-service"), null);
  assert.equal(resolveCatalogItem("maintenance", SERVICE_STARTER_PLANS[0].slug), null);
});

test("CF08 checkout API never reads an amount from the request body", () => {
  const route = fs.readFileSync("src/app/api/checkout/create/route.ts", "utf8");
  const from = route.indexOf("const bodySchema");
  const schemaBlock = route.slice(from, route.indexOf("\n});", from));
  assert.ok(!/amount|price|paise|total/i.test(schemaBlock), "request schema must not accept a price");
  const start = fs.readFileSync("src/lib/payments/start-checkout.ts", "utf8");
  assert.ok(start.includes("resolveCatalogItem("), "price must come from the server catalogue");
});

test("CF09 settlement re-checks Cashfree and requires PAID, INR and the exact amount", () => {
  const src = fs.readFileSync("src/lib/payments/checkout.ts", "utf8");
  assert.ok(src.includes("fetchCashfreeOrder(") && src.includes("fetchCashfreePayments("));
  assert.ok(src.includes('order_status === "PAID"'));
  // The amount gate itself is one pure function, proved by behaviour in
  // tests/unit/paid-amount-matches.test.ts. Here we only hold that settlement
  // still goes through it rather than marking an order paid on its own.
  assert.ok(src.includes("paidAmountMatches(cfOrder, success, order.total_paise)"));
  assert.ok(paidAmountMatches({ order_amount: 100, order_currency: "INR" }, { payment_amount: 100, payment_currency: "INR" }, 10000));
  assert.ok(!paidAmountMatches({ order_amount: 1, order_currency: "INR" }, { payment_amount: 1, payment_currency: "INR" }, 10000));
  assert.ok(!paidAmountMatches({ order_amount: 100, order_currency: "USD" }, { payment_amount: 100, payment_currency: "USD" }, 10000));
  // Idempotent: only the first caller flips the row to paid and runs fulfilment.
  assert.ok(src.includes('.neq("status", "paid")'));
});

test("CF10 webhook route verifies the signature on the raw body before acting", () => {
  const src = fs.readFileSync("src/app/api/webhooks/cashfree/route.ts", "utf8");
  assert.ok(src.includes("verifyWebhookSignature("));
  assert.match(src, /await \w+\.text\(\)/, "must verify the raw body, not re-serialised JSON");
});

test("CF11 server-side pricing: the 3 packages price at starting price + 18% GST", () => {
  assert.deepEqual(
    PACKAGE_PLANS.map((p: { slug: string; startingPricePaise: number }) => [p.slug, p.startingPricePaise]),
    [["digital-launch-pack", 2999900], ["business-pro-pack", 5999900], ["enterprise-pack", 14999900]]
  );
  for (const pack of PACKAGE_PLANS) {
    const item = resolveCatalogItem("service_starter", pack.slug);
    assert.ok(item, pack.slug);
    assert.equal(item.totalPaise, withGst(pack.startingPricePaise).totalPaise, pack.slug);
  }
});

test("CF12 maintenance add-on: every service and package has 3 priced tiers, yearly = 12x monthly", () => {
  const slugs = [...SERVICE_STARTER_PLANS, ...PACKAGE_PLANS].map((p: { slug: string }) => p.slug);
  for (const slug of slugs) {
    for (const tier of ["essential", "growth", "priority"] as const) {
      const m = maintenancePrice(slug, tier, "monthly");
      const y = maintenancePrice(slug, tier, "annual");
      assert.ok(m && y, `${slug} ${tier}`);
      assert.ok(m.totalPaise > 0, `${slug} ${tier} must not be free`);
      assert.equal(y.basePaise, m.basePaise * 12, `${slug} ${tier} yearly`);
    }
  }
});

test("CF13 maintenance add-on is only accepted with a starting plan and is priced by the server", () => {
  const start = fs.readFileSync("src/lib/payments/start-checkout.ts", "utf8");
  assert.ok(/input\.purpose !== "service_starter"/.test(start), "add-on must be refused for other purposes");
  assert.ok(/resolveCatalogItem\("maintenance", input\.slug/.test(start), "add-on price must come from the catalogue");
  const route = fs.readFileSync("src/app/api/checkout/create/route.ts", "utf8");
  assert.ok(route.includes("maintenanceAddonSchema"), "route must validate the add-on with Zod");
});

test("CF14 GST switch: no GSTIN means no GST is charged and invoices are not tax invoices", async () => {
  const tax = await import("../../src/config/tax.ts");
  const { COMPANY } = await import("../../src/config/company.ts");
  if (COMPANY.registration.gstin) {
    assert.equal(tax.GST_RATE_BPS, 1800);
    assert.equal(tax.INVOICE_TITLE, "Tax Invoice");
    return;
  }
  assert.equal(tax.GST_REGISTERED, false);
  assert.equal(tax.GST_RATE_BPS, 0);
  assert.equal(tax.INVOICE_TITLE, "Invoice");
  const starter = resolveCatalogItem("service_starter", SERVICE_STARTER_PLANS[0].slug);
  assert.ok(starter);
  assert.equal(starter.gstPaise, 0, "no GST while unregistered");
  assert.equal(starter.totalPaise, SERVICE_STARTER_PLANS[0].startingPricePaise);
  const consult = resolveCatalogItem("consultation", "x");
  assert.equal(consult?.totalPaise, 4900);
  assert.equal(consult?.gstPaise, 0);
  for (const f of [
    "src/app/api/admin/quotations/[id]/commercial-approve/route.ts",
  ]) {
    assert.ok(fs.readFileSync(f, "utf8").includes("GST_REGISTERED"), `${f} must block GST while unregistered`);
  }
});

test("each package costs more than the single services it bundles", () => {
  const website = SERVICE_STARTER_PLANS.find((p: { slug: string }) => p.slug === "business-website");
  assert.ok(website);
  const [launch, pro, enterprise] = PACKAGE_PLANS.map((p: { startingPricePaise: number }) => p.startingPricePaise);
  assert.ok(launch > website.startingPricePaise, "Digital Launch Pack must cost more than one website");
  assert.ok(pro > launch && enterprise > pro, "packages rise in price");
});
