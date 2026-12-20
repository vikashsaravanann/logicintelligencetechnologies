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
  assert.equal(resolveRateCard("logic-swift-1.0")?.displayName, "Logic Swift 1.0");
  assert.equal(resolveRateCard("core")?.displayName, "Logic Core 1.0");
  assert.equal(resolveRateCard("Logic Apex 1.0")?.apiId, "logic-apex-1.0");
  assert.equal(resolveRateCard("logic-pulse-1"), null);
  assert.equal(resolveRateCard("logic-vision-1"), null);
  assert.equal(resolveRateCard("logic-whisper-1"), null);
});

test("computeApiUsageCost calculates exact integer minor units for 1M uncached tokens", () => {
  const opus = computeApiUsageCost({
    model: "logic-swift-1.0",
    promptTokens: 1_000_000,
    completionTokens: 1_000_000,
  });
  assert.equal(opus.ok, true);
  if (opus.ok) {
    assert.equal(opus.value.retailCostMicroUsd, 350_000 + 750_000);
    assert.equal(opus.value.retailCostPaise, 3234 + 6929);
    assert.ok(opus.value.retailCostMicroUsd > opus.value.upstreamCostMicroUsd);
  }
});

test("computeApiUsageCost applies Batch 40% retail discount and preserves positive margin", () => {
  const standard = computeApiUsageCost({
    model: "logic-apex-1.0",
    promptTokens: 500_000,
    cachedInputTokens: 100_000,
    completionTokens: 200_000,
    isBatch: false,
  });
  const batch = computeApiUsageCost({
    model: "logic-apex-1.0",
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
    model: "logic-core-1.0",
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
    computeApiUsageCost({ model: "swift", promptTokens: -1, completionTokens: 10 }).ok,
    false,
  );
  assert.equal(
    computeApiUsageCost({ model: "swift", promptTokens: Number.NaN, completionTokens: 10 }).ok,
    false,
  );
  assert.equal(
    computeApiUsageCost({ model: "swift", promptTokens: 10, cachedInputTokens: 11, completionTokens: 0 }).ok,
    false,
  );
  assert.equal(
    computeApiUsageCost({ model: "swift", promptTokens: 10.5, completionTokens: 0 }).ok,
    false,
  );
});

test("computeAudioSttCost bills Whisper audio accurately in integer minor units", () => {
  const hour = computeAudioSttCost(3600);
  assert.equal(hour.ok, true);
  if (hour.ok) {
    assert.equal(hour.value.retailCostMicroUsd, 120_000);
    assert.equal(hour.value.retailCostPaise, 1109);
    assert.equal(hour.value.upstreamCostMicroUsd, 40_000);
  }
  assert.equal(computeAudioSttCost(-5).ok, false);
});

test("property: every valid request produces non-negative integer cost >= upstream cost", () => {
  fc.assert(
    fc.property(
      fc.constantFrom("swift", "core", "prism", "forge", "apex"),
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

test("getRateCardSnapshot exposes only the 5 approved models and deterministic estimator", () => {
  const snap = getRateCardSnapshot();
  assert.equal(snap.models.length, 5);
  assert.equal(Object.keys(LIT_API_RATE_CARDS).length, 5);
  assert.equal(estimatePromptTokens(""), 0);
  assert.equal(estimatePromptTokens("hello world"), 3);
});
