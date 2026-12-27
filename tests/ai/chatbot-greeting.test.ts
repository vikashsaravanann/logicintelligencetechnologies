import test from "node:test";
import assert from "node:assert/strict";

test("Logic launcher is a borderless round Logic Voice logo that opens /logic", async () => {
  const fs = await import("node:fs");
  const path = await import("node:path");
  const launcher = fs.readFileSync(path.join(process.cwd(), "src/components/shared/logic-launcher.tsx"), "utf-8");
  assert.ok(launcher.includes('href="/logic/new"'), "launcher must open Logic Super Intelligence");
  assert.ok(launcher.includes("rounded-full") && launcher.includes("object-cover"), "logo must fill a circle edge to edge");
  assert.ok(!/\bborder\b(?!-)/.test(launcher) && !launcher.includes("ring-1"), "launcher must have no outline");
  assert.ok(launcher.includes("lit-logic-voice"), "launcher must use the Logic Voice logo");
  assert.ok(!fs.existsSync(path.join(process.cwd(), "src/components/shared/support-chat-widget.tsx")), "old chat widget must be removed");
});
