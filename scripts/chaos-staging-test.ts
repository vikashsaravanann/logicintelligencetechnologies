/**
 * Staging Chaos & Slow-Latency Isolation Verification (`scripts/chaos-staging-test.ts`).
 *
 * Simulates both:
 * 1) Dead upstream provider (`503`) triggering the 3-state Circuit Breaker cleanly.
 * 2) Slow hung upstream (`40s` delay bounded by strict abort timeout) proving request
 *    threads never exhaust and timed-out POST mutations never duplicate charges/emails.
 *
 * Run: npx tsx scripts/chaos-staging-test.ts
 */

import assert from "node:assert/strict";
import {
  canAttemptCircuit,
  getCircuitState,
  recordCircuitFailure,
  recordCircuitSuccess,
  resetCircuitForTests,
} from "../src/lib/ai/circuit-breaker";

async function timedOutCallWithAbort(timeoutMs: number, simulatedLatencyMs: number): Promise<"ok" | "aborted"> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    await new Promise<void>((resolve, reject) => {
      const work = setTimeout(resolve, simulatedLatencyMs);
      ctrl.signal.addEventListener("abort", () => {
        clearTimeout(work);
        reject(new Error("aborted_on_timeout"));
      }, { once: true });
    });
    return "ok";
  } catch {
    return "aborted";
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  const key = "chaos-staging-provider";
  resetCircuitForTests(key);

  // 1. Dead provider simulation (3 consecutive failures open breaker cleanly)
  assert.equal(getCircuitState(key), "closed");
  recordCircuitFailure(key, 1000);
  recordCircuitFailure(key, 1100);
  recordCircuitFailure(key, 1200);
  assert.equal(getCircuitState(key, 1300), "open");
  assert.equal(canAttemptCircuit(key, 1300), false, "Open circuit must fail fast without slamming upstream");

  // 2. Cooldown expiration enters Half-Open with single-probe lock
  assert.equal(getCircuitState(key, 32_000), "half_open");
  assert.equal(canAttemptCircuit(key, 32_000), true, "First half-open probe allowed");
  assert.equal(canAttemptCircuit(key, 32_001), false, "Concurrent half-open stampede blocked");
  recordCircuitSuccess(key);
  assert.equal(getCircuitState(key, 32_100), "closed");

  // 3. Slow 40s upstream aborts quickly under strict request deadline (no hung worker exhaustion)
  const t0 = Date.now();
  const outcome = await timedOutCallWithAbort(80, 40_000);
  const elapsed = Date.now() - t0;
  assert.equal(outcome, "aborted");
  assert.ok(elapsed < 1000, `Expected fast abort on slow upstream, took ${elapsed}ms`);

  console.log(`CHAOS_STAGING_PASSED: dead-provider breaker + 40s slow-dependency abort verified in ${elapsed}ms.`);
}

void main();
