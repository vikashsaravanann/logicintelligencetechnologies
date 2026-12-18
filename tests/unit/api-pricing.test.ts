import assert from "node:assert/strict";
import test from "node:test";
import fc from "fast-check";
import {
  LIT_API_RATE_CARDS,
  WEB_SEARCH_RETAIL_PAISE,
  computeApiUsageCost,
  computeAudioSttCost,
  estimatePromptTokens,
  getRateCardSnapshot,
  resolveRateCard,
} from "../../src/lib/money/api-pricing";

test("resolveRateCard resolves all 3 approved LIT models and rejects unknown names", () => {
  assert.equal(resolveRateCard("logic-opus-0.1")?.displayName, "Logic Opus 0.1");
  assert.equal(resolveRateCard("cadence")?.displayName, "Logic Cadence 0.1");
  assert.equal(resolveRateCard("Logic Symphony 0.1")?.apiId, "logic-symphony-0.1");
  assert.equal(resolveRateCard("logic-pulse-1"), null);
  assert.equal(resolveRateCard("logic-vision-1"), null);
  assert.equal(resolveRateCard("logic-whisper-1"), null);
});

test("computeApiUsageCost calculates exact integer minor units for 1M uncached tokens", () => {
  const opus = computeApiUsageCost({
    model: "logic-opus-0.1",
    promptTokens: 1_000_000,
    completionTokens: 1_000_000,
  });
  assert.equal(opus.ok, true);
  if (opus.ok) {
    assert.equal(opus.value.retailCostMicroUsd, 450_000 + 950_000);
    assert.equal(opus.value.retailCostPaise, 4200 + 8800);
    assert.ok(opus.value.retailCostMicroUsd > opus.value.upstreamCostMicroUsd);
  }
});

test("computeApiUsageCost applies Batch 40% retail discount and preserves positive margin", () => {
  const standard = computeApiUsageCost({
    model: "logic-symphony-0.1",
    promptTokens: 500_000,
    cachedInputTokens: 100_000,
    completionTokens: 200_000,
    isBatch: false,
  });
  const batch = computeApiUsageCost({
    model: "logic-symphony-0.1",
    promptTokens: 500_000,
    cachedInputTokens: 100_000,
    completionTokens: 200_000,
    isBatch: true,
  });
  assert.equal(standard.ok, true);
  assert.equal(batch.ok, true);
  if (standard.ok && batch.ok) {
    assert.ok(batch.value.retailCostMicroUsd < standard.value.retailCostMicroUsd);
    assert.ok(batch.value.retailCostMicroUsd > batch.value.upstreamCostMicroUsd);
  }
});

test("computeApiUsageCost adds live web search charges deterministically", () => {
  const res = computeApiUsageCost({
    model: "logic-cadence-0.1",
    promptTokens: 0,
    completionTokens: 0,
    webSearchCount: 3,
  });
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.value.retailCostPaise, 3 * WEB_SEARCH_RETAIL_PAISE);
    assert.equal(res.value.retailCostMicroUsd, 36_000);
  }
});

test("computeApiUsageCost rejects malformed, negative, NaN, and cached>prompt inputs", () => {
  assert.equal(
    computeApiUsageCost({ model: "unknown", promptTokens: 10, completionTokens: 10 }).ok,
    false,
  );
  assert.equal(
    computeApiUsageCost({ model: "opus", promptTokens: -1, completionTokens: 10 }).ok,
    false,
  );
  assert.equal(
    computeApiUsageCost({ model: "opus", promptTokens: Number.NaN, completionTokens: 10 }).ok,
    false,
  );
  assert.equal(
    computeApiUsageCost({ model: "opus", promptTokens: 10, cachedInputTokens: 11, completionTokens: 0 }).ok,
    false,
  );
  assert.equal(
    computeApiUsageCost({ model: "opus", promptTokens: 10.5, completionTokens: 0 }).ok,
    false,
  );
});

test("computeAudioSttCost bills Whisper audio accurately in integer minor units", () => {
  const hour = computeAudioSttCost(3600);
  assert.equal(hour.ok, true);
  if (hour.ok) {
    assert.equal(hour.value.retailCostMicroUsd, 120_000);
    assert.equal(hour.value.retailCostPaise, 1110);
    assert.equal(hour.value.upstreamCostMicroUsd, 40_000);
  }
  assert.equal(computeAudioSttCost(-5).ok, false);
});

test("property: every valid request produces non-negative integer cost >= upstream cost", () => {
  fc.assert(
    fc.property(
      fc.constantFrom("opus", "cadence", "symphony"),
      fc.integer({ min: 0, max: 2_000_000 }),
      fc.integer({ min: 0, max: 2_000_000 }),
      fc.integer({ min: 0, max: 20 }),
      fc.boolean(),
      (model, prompt, completion, searches, isBatch) => {
        const cached = Math.floor(prompt / 3);
        const res = computeApiUsageCost({
          model,
          promptTokens: prompt,
          cachedInputTokens: cached,
          completionTokens: completion,
          webSearchCount: searches,
          isBatch,
        });
        assert.equal(res.ok, true);
        if (res.ok) {
          assert.ok(Number.isInteger(res.value.retailCostMicroUsd));
          assert.ok(Number.isInteger(res.value.retailCostPaise));
          assert.ok(res.value.retailCostMicroUsd >= res.value.upstreamCostMicroUsd);
        }
      },
    ),
  );
});

test("getRateCardSnapshot exposes only the 3 approved models and deterministic estimator", () => {
  const snap = getRateCardSnapshot();
  assert.equal(snap.models.length, 3);
  assert.equal(Object.keys(LIT_API_RATE_CARDS).length, 3);
  assert.equal(estimatePromptTokens(""), 0);
  assert.equal(estimatePromptTokens("hello world"), 3);
});
