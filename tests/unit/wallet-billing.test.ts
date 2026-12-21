import { test } from "node:test";
import assert from "node:assert/strict";
import { parseTopupRupees, usageCostPaise, reserveEstimatePaise, TOPUP_MIN_RUPEES, TOPUP_MAX_RUPEES } from "../../src/lib/billing/wallet";

test("top-up amounts must be whole rupees inside the allowed range", () => {
  assert.deepEqual(parseTopupRupees("500"), { ok: true, paise: 50_000 });
  assert.deepEqual(parseTopupRupees(String(TOPUP_MIN_RUPEES)), { ok: true, paise: TOPUP_MIN_RUPEES * 100 });
  assert.deepEqual(parseTopupRupees(String(TOPUP_MAX_RUPEES)), { ok: true, paise: TOPUP_MAX_RUPEES * 100 });
  for (const bad of ["", "abc", "99", "50001", "-500", "500.5", "1e3", "NaN", "0500x"]) {
    assert.equal(parseTopupRupees(bad).ok, false, bad);
  }
});

test("usage cost is the blended input/output rate, rounded up to whole paise", () => {
  const card = { inputPaise1m: 4200, outputPaise1m: 8800 };
  assert.equal(usageCostPaise(0, card), 0);
  assert.equal(usageCostPaise(1, card), 1); // never charges a fraction of a paisa
  assert.equal(usageCostPaise(1_000_000, card), 6500); // (4200 + 8800) / 2
  assert.equal(usageCostPaise(1500, card), 10); // 1500 * 13000 / 2e6 = 9.75 → 10
  assert.equal(usageCostPaise(-5, card), 0);
  assert.equal(usageCostPaise(Number.NaN, card), 0);
});

test("the reservation covers the reply budget plus prompt headroom", () => {
  const card = { inputPaise1m: 4200, outputPaise1m: 8800 };
  assert.equal(reserveEstimatePaise(undefined, card), usageCostPaise(4096 + 4000, card));
  assert.equal(reserveEstimatePaise(1000, card), usageCostPaise(5000, card));
});

import { reloadReminder } from "../../src/lib/billing/wallet";

test("auto-reload reminder: only when on, below threshold and inside the monthly cap", () => {
  const base = { enabled: true, availablePaise: 10_000, thresholdPaise: 20_000, amountPaise: 100_000, monthlyCapPaise: 500_000, toppedUpThisMonthPaise: 0 };
  assert.deepEqual(reloadReminder(base), { send: true, amountPaise: 100_000 });
  assert.equal(reloadReminder({ ...base, enabled: false }).send, false);
  assert.equal(reloadReminder({ ...base, availablePaise: 20_000 }).send, false); // not below
  assert.equal(reloadReminder({ ...base, toppedUpThisMonthPaise: 450_000 }).send, false); // would pass the cap
  assert.equal(reloadReminder({ ...base, amountPaise: 0 }).send, false);
});
