import { test } from "node:test";
import assert from "node:assert/strict";
import fc from "fast-check";
import { calculateTaxAndTotals } from "../../src/lib/payments/calculations";
import { calculateLineTotalStrict, calculateMilestones } from "../../src/lib/quotations/pricing";
import { calculateCscRevenueSplit, parseRupeesToPaiseStrict } from "../../src/lib/pure/csc-split";
import { nextAttemptAt } from "../../src/lib/email/retry";

test("property: integer-paise invoice & tax totals conserve sums and stay non-negative (150 runs)", () => {
  fc.assert(
    fc.property(
      fc.array(fc.record({ quantity: fc.integer({ min: 1, max: 50 }), unitPricePaise: fc.integer({ min: 100, max: 5_000_000 }) }), { minLength: 1, maxLength: 12 }),
      fc.boolean(),
      fc.constantFrom(0, 500, 1200, 1800),
      (items, isInterstate, gstRateBps) => {
        const lines = items.map((item) => calculateLineTotalStrict(item.unitPricePaise, item.quantity, false));
        const subtotalPaise = lines.reduce((sum, line) => sum + (line.ok ? line.value : assert.fail("a valid line must have a total")), 0);
        assert.equal(subtotalPaise, items.reduce((sum, item) => sum + item.quantity * item.unitPricePaise, 0), "a line is quantity times price");
        const input = Object.freeze({ subtotalPaise, discountPaise: 0, isInterstate, gstRateBps });
        const a = calculateTaxAndTotals(input);
        assert.deepEqual(a, calculateTaxAndTotals(input), "Tax calculation must be deterministic");
        for (const value of [a.subtotalPaise, a.totalTaxPaise, a.totalPayablePaise]) assert.ok(Number.isInteger(value) && value >= 0);
        assert.equal(a.totalPayablePaise, a.subtotalPaise + a.totalTaxPaise);
        assert.equal(isInterstate ? a.igstPaise : a.cgstPaise + a.sgstPaise, a.totalTaxPaise);
      },
    ),
    { numRuns: 150 },
  );
});

test("property: CSC 4.0% + optional ₹499 split strictly conserves net paise & rejects invalid inputs (150 runs)", () => {
  fc.assert(
    fc.property(
      fc.integer({ min: 0, max: 50_000_000 }),
      fc.boolean(),
      fc.integer({ min: 0, max: 10_000 }),
      (grossPaise, addon, shareBps) => {
        const input = Object.freeze({ grossPaise, includeOptional499Addon: addon, partnerShareBps: shareBps });
        const r1 = calculateCscRevenueSplit(input);
        const r2 = calculateCscRevenueSplit(input);
        assert.deepEqual(r1, r2);
        assert.equal(r1.ok, true);
        if (!r1.ok) return;
        const v = r1.value;
        assert.equal(v.partnerPayoutPaise + v.litRetainedPaise, v.distributableNetPaise);
        assert.ok(v.platformFeePaise >= 0 && v.distributableNetPaise >= 0);
        if (grossPaise >= v.platformFeePaise + v.optionalAddonPaise) {
          assert.equal(v.platformFeePaise + v.optionalAddonPaise + v.distributableNetPaise, grossPaise);
        }
      },
    ),
    { numRuns: 150 },
  );

  assert.equal(parseRupeesToPaiseStrict(Number.NaN).ok, false);
  assert.equal(parseRupeesToPaiseStrict(-10).ok, false);
  assert.equal(calculateLineTotalStrict(null, 2, false).ok, false);
});

test("property: quotation 50/50 milestones + GST discounts stay within bounds & deterministic retries work", () => {
  fc.assert(
    fc.property(
      fc.integer({ min: 0, max: 100_000_000 }),
      fc.integer({ min: 0, max: 200_000_000 }),
      (subtotalPaise, rawDiscount) => {
        const totals = calculateTaxAndTotals({ subtotalPaise, discountPaise: rawDiscount, isInterstate: false, gstRateBps: 1800 });
        assert.ok(totals.discountPaise <= totals.subtotalPaise);
        assert.equal(totals.cgstPaise + totals.sgstPaise, totals.totalTaxPaise);
        assert.equal(totals.totalPayablePaise, totals.taxableAmountPaise + totals.totalTaxPaise);
        const ms = calculateMilestones(totals.totalPayablePaise);
        assert.equal(ms.milestone1Paise + ms.milestone2Paise, totals.totalPayablePaise);
      },
    ),
    { numRuns: 120 },
  );

  // Deterministic retry backoff when jitter is injected explicitly
  const t1 = nextAttemptAt(2, 1_700_000_000_000, 1234).getTime();
  const t2 = nextAttemptAt(2, 1_700_000_000_000, 1234).getTime();
  assert.equal(t1, t2);
});
