import assert from "node:assert/strict";
import test from "node:test";
import { modelMixFromUsage } from "../../src/config/logic-models";

test("traffic mix lists all five models and files each call under the right one", () => {
  const mix = modelMixFromUsage([
    { model: "logic-prism-1.0" },
    { model: "Logic Forge 1.0" },
    { model: "forge" },
    { model: "logic-swift-1.0" },
    { model: "symphony" },
    { model: "logic-cadence-0.1" },
  ]);
  assert.deepEqual(
    mix.map((m) => [m.name, m.calls]),
    [["Swift", 1], ["Core", 1], ["Prism", 1], ["Forge", 2], ["Apex", 1]],
  );
});

test("unknown model ids go to Other instead of inflating Swift", () => {
  const mix = modelMixFromUsage([{ model: "gpt-something" }, { model: null }]);
  assert.equal(mix.find((m) => m.name === "Swift")?.calls, 0);
  assert.equal(mix.find((m) => m.name === "Other")?.calls, 2);
});
