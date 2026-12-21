import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// React does not patch attribute mismatches when hydrating in production. If the
// first state reads localStorage, the server-rendered "light" page stays on screen
// even when the saved theme is dark. The saved theme must be applied in an effect.
test("useLogicTheme starts from the server value, not localStorage", () => {
  const src = readFileSync(new URL("../../src/features/logic-ai/logic-theme.ts", import.meta.url), "utf8");
  const hook = src.slice(src.indexOf("export function useLogicTheme"), src.indexOf("const resolved = resolveLogicTheme"));
  assert.doesNotMatch(hook, /useState<LogicThemeMode>\(\s*\(\)\s*=>\s*readStoredTheme/);
  assert.match(hook, /useState<LogicThemeMode>\(initialMode\)/);
});
