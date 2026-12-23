require.cache[require.resolve("server-only")] = { id: require.resolve("server-only"), filename: require.resolve("server-only"), loaded: true, exports: {} } as unknown as NodeModule;
import assert from "node:assert/strict";
import test from "node:test";
const { publishAttempts } = require("../../src/lib/qstash/client") as typeof import("../../src/lib/qstash/client");

test("QStash notBefore is sent in seconds, never milliseconds", () => {
  const ms = Date.UTC(2026, 11, 30, 10, 0, 0);
  const [first, second] = publishAttempts({ notBefore: ms });
  assert.equal(first.notBefore, ms / 1000);
  assert.equal(second.notBefore, ms / 1000);
  assert.equal(publishAttempts({ notBefore: 1_800_000_000 })[0].notBefore, 1_800_000_000);
});

test("retries stay within the plan cap and a plan-safe fallback exists", () => {
  const [first, second] = publishAttempts({ retries: 5, deduplicationId: "x" });
  assert.equal(first.retries, 3);
  assert.equal(second.retries, 1);
  assert.equal(second.retryDelay, undefined);
  assert.equal(second.deduplicationId, "x");
});

test("no attempt sends a custom retry-delay expression (the plan rejects it with 400)", () => {
  for (const attempt of publishAttempts({ retries: 3, deduplicationId: "y" })) {
    assert.equal(attempt.retryDelay, undefined);
    assert.equal(attempt.deduplicationId, "y");
  }
});
