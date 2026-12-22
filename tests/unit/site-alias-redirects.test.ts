import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { PATH_ALIASES, aliasRedirects } from "../../src/config/site-links";

test("every wrong path a visitor might type redirects to a real page", () => {
  const redirects = aliasRedirects();
  assert.ok(redirects.some((r) => r.source === "/career" && r.destination === "/jobs" && r.permanent));
  assert.equal(redirects.length, Object.keys(PATH_ALIASES).length);
  for (const { source } of redirects) {
    // An alias must never shadow a page that really exists.
    const seg = source.slice(1);
    assert.ok(!existsSync(`src/app/(marketing)/${seg}/page.tsx`) && !existsSync(`src/app/${seg}/page.tsx`), `${source} is a real page`);
  }
});

test("the Concepts guide is admin-only: public links to it go to /docs", async () => {
  const { canonicalPath } = await import("../../src/config/site-links");
  assert.equal(canonicalPath("/docs/concepts"), "/docs");
  assert.equal(canonicalPath("/docs/quickstart"), "/docs/quickstart");
  assert.ok(!existsSync("src/app/docs/concepts/page.tsx"));
  assert.ok(existsSync("src/app/admin/ai-lab/page.tsx"));
});
