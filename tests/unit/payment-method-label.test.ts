import { test } from "node:test";
import assert from "node:assert/strict";
import { paymentMethodLabel } from "../../src/lib/payments/method-label";

test("card payments record the network; other methods keep their group", () => {
  assert.equal(paymentMethodLabel({ payment_group: "credit_card", payment_method: { card: { card_network: "visa", card_type: "credit_card" } } }), "credit_card · visa");
  assert.equal(paymentMethodLabel({ payment_group: "debit_card", payment_method: { card: { card_network: "mastercard" } } }), "debit_card · mastercard");
  assert.equal(paymentMethodLabel({ payment_group: "upi", payment_method: { upi: { upi_id: "x@okhdfc" } } }), "upi");
  assert.equal(paymentMethodLabel({}), null);
});

test("admin labels read naturally", async () => {
  const { paymentMethodDisplay } = await import("../../src/lib/payments/method-label");
  assert.equal(paymentMethodDisplay("credit_card · visa"), "Credit card · Visa");
  assert.equal(paymentMethodDisplay("debit_card · mastercard"), "Debit card · Mastercard");
  assert.equal(paymentMethodDisplay("net_banking"), "Net banking");
  assert.equal(paymentMethodDisplay("upi"), "UPI");
  assert.equal(paymentMethodDisplay(null), "Unknown");
});
