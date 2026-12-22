import assert from "node:assert/strict";
import test from "node:test";
import { trackListener } from "../../src/lib/native/capacitor-listener";

test("Android bridge: a plain handle (no .then) is accepted and removable", async () => {
  let removed = 0;
  let kept: (() => void) | null = null;
  assert.doesNotThrow(() => trackListener({ remove: () => { removed++; } }, () => false, (r) => { kept = r; }));
  await new Promise((r) => setTimeout(r, 0));
  assert.ok(kept, "keeps a remover");
  kept!();
  assert.equal(removed, 1);
});

test("iOS/web: a Promise handle works, and is removed at once if already disposed", async () => {
  let removed = 0;
  trackListener(Promise.resolve({ remove: async () => { removed++; } }), () => true, () => assert.fail("should not keep"));
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(removed, 1);
});

test("a rejected listener never throws", async () => {
  trackListener(Promise.reject(new Error("no plugin")), () => false, () => undefined);
  await new Promise((r) => setTimeout(r, 0));
});
