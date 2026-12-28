/**
 * What Cashfree says was paid, against what we asked for.
 *
 * This is the gate that decides whether a payment becomes "paid" or goes to a
 * human. It has to let a foreign card through and still refuse a short
 * payment, so both halves are tested here rather than assumed.
 */
import { strict as assert } from "node:assert";
import { describe, it } from "node:test";

import { paidAmountMatches } from "../../src/lib/payments/amount-check";

// An order for ₹8,500, the figure used in Cashfree's own worked example.
const TOTAL = 850000;
const order = { order_amount: 8500, order_currency: "INR" } as const;

describe("paidAmountMatches", () => {
  it("accepts an Indian card paying the exact amount in rupees", () => {
    assert.equal(paidAmountMatches(order, { payment_amount: 8500, payment_currency: "INR" }, TOTAL), true);
  });

  it("accepts a foreign card charged in its own currency", () => {
    // Pay Native: the customer sees USD 101, we are settled ₹8,500. Comparing
    // 101 against 8500 is what used to send this to review.
    assert.equal(paidAmountMatches(order, { payment_amount: 101, payment_currency: "USD" }, TOTAL), true);
    assert.equal(paidAmountMatches(order, { payment_amount: 94.5, payment_currency: "eur" }, TOTAL), true);
  });

  it("refuses a short payment in rupees", () => {
    assert.equal(paidAmountMatches(order, { payment_amount: 85, payment_currency: "INR" }, TOTAL), false);
    assert.equal(paidAmountMatches(order, { payment_amount: 8499.99, payment_currency: "INR" }, TOTAL), false);
  });

  it("refuses an order that is not for our exact total, whatever currency paid it", () => {
    const short = { order_amount: 85, order_currency: "INR" } as const;
    assert.equal(paidAmountMatches(short, { payment_amount: 85, payment_currency: "INR" }, TOTAL), false);
    // The foreign path must not become a way around the order check.
    assert.equal(paidAmountMatches(short, { payment_amount: 101, payment_currency: "USD" }, TOTAL), false);
  });

  it("refuses an order raised in anything but rupees", () => {
    const usdOrder = { order_amount: 8500, order_currency: "USD" } as const;
    assert.equal(paidAmountMatches(usdOrder, { payment_amount: 8500, payment_currency: "USD" }, TOTAL), false);
  });

  it("refuses a foreign payment with no real figure on it", () => {
    for (const amount of [0, -101, Number.NaN, Number.POSITIVE_INFINITY]) {
      assert.equal(
        paidAmountMatches(order, { payment_amount: amount, payment_currency: "USD" }, TOTAL),
        false,
        `an amount of ${String(amount)} must not pass`,
      );
    }
  });

  it("treats a missing currency as rupees, which is what Cashfree means by it", () => {
    assert.equal(
      paidAmountMatches(order, { payment_amount: 8500, payment_currency: undefined as unknown as string }, TOTAL),
      true,
    );
    assert.equal(
      paidAmountMatches(order, { payment_amount: 101, payment_currency: undefined as unknown as string }, TOTAL),
      false,
    );
  });
});
