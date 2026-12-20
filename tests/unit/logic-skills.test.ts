import assert from "node:assert/strict";
import test from "node:test";
import { LOGIC_SKILLS } from "../../src/config/logic-skills";
import { MODEL_ID_VALUES } from "../../src/config/logic-models";

// Mirrors the Assistant schema limits in src/app/api/logic/[...action]/route.ts,
// so every Install button produces a request the API accepts.
test("every skill fits the Custom Assistant API limits", () => {
  const ids = new Set<string>();
  for (const s of LOGIC_SKILLS) {
    assert.ok(!ids.has(s.id), `duplicate id ${s.id}`);
    ids.add(s.id);
    assert.ok(s.name.length >= 1 && s.name.length <= 60, s.id);
    assert.ok(s.description.length <= 300, s.id);
    assert.ok(s.instructions.length >= 1 && s.instructions.length <= 4000, s.id);
    assert.ok(s.starter.length <= 300, s.id);
    assert.ok((MODEL_ID_VALUES as readonly string[]).includes(s.default_model), s.id);
    assert.doesNotMatch(`${s.name} ${s.description} ${s.instructions}`, /\bfree\b/i, `${s.id} must not advertise free`);
  }
});
