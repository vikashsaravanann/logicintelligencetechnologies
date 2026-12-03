import assert from "node:assert/strict";
import test from "node:test";
import {
  canAttemptCircuit,
  getCircuitState,
  recordCircuitFailure,
  recordCircuitSuccess,
  resetCircuitForTests,
} from "../../src/lib/ai/circuit-breaker";

test("circuit breaker transitions closed -> open -> half_open -> closed cleanly", () => {
  const key = "groq-test";
  resetCircuitForTests(key);
  const t0 = 1_000_000;

  assert.equal(getCircuitState(key, t0), "closed");
  assert.equal(canAttemptCircuit(key, t0), true);

  recordCircuitFailure(key, t0 + 100);
  recordCircuitFailure(key, t0 + 200);
  assert.equal(getCircuitState(key, t0 + 300), "closed");

  // 3rd consecutive failure opens the breaker
  recordCircuitFailure(key, t0 + 400);
  assert.equal(getCircuitState(key, t0 + 500), "open");
  assert.equal(canAttemptCircuit(key, t0 + 500), false);

  // After 30s cooldown, breaker enters half_open and allows exactly one probe
  const tHalf = t0 + 31_000;
  assert.equal(getCircuitState(key, tHalf), "half_open");
  assert.equal(canAttemptCircuit(key, tHalf), true);
  assert.equal(canAttemptCircuit(key, tHalf + 10), false);

  // Successful probe closes the breaker again
  recordCircuitSuccess(key);
  assert.equal(getCircuitState(key, tHalf + 20), "closed");
  assert.equal(canAttemptCircuit(key, tHalf + 30), true);
});
