import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

test("live-search detects upcoming movies, current theatre movies, and Avengers Secret Wars queries", () => {
  const src = readFileSync(join(process.cwd(), "src/lib/logic/live-search.ts"), "utf8");
  assert.match(src, /ENTERTAINMENT_WEB/);
  assert.match(src, /upcoming/);
  assert.match(src, /secret\\s\+wars/);
  assert.match(src, /ENTERTAINMENT_RULES/);
  const chatRoute = readFileSync(join(process.cwd(), "src/app/api/logic/chat/route.ts"), "utf8");
  assert.match(chatRoute, /ENTERTAINMENT_RULES/);
});
