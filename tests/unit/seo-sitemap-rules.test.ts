import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// /company/facts is a public page (company facts for search and AI tools);
// the sitemap checker must not flag it as private.
const src = readFileSync("src/lib/seo/scheduler.ts", "utf8");
const list = src.slice(src.indexOf("const DISALLOWED_ROUTE_PATTERNS"), src.indexOf("];", src.indexOf("const DISALLOWED_ROUTE_PATTERNS")));

test("sitemap checker treats /company/facts as public", () => {
  assert.doesNotMatch(list, /"\/company"/);
  assert.match(list, /"\/admin"/);
});
