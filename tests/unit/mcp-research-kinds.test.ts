import assert from "node:assert/strict";
import test from "node:test";
import { researchKinds } from "../../src/lib/mcp/research-kinds";

test("stocks maps to the engine's markets search", () => {
  assert.equal(researchKinds("stocks", null)[0], "markets");
});

test("a forced kind that misses falls back to the detected kind, then web", () => {
  assert.deepEqual(researchKinds("places", "locate"), ["places", "locate", "web"]);
  assert.deepEqual(researchKinds("auto", "news"), ["news", "web"]);
  assert.deepEqual(researchKinds("auto", null), ["web"]);
  assert.deepEqual(researchKinds("locate", "locate"), ["locate", "web"]);
});
