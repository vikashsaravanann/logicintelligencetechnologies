import assert from "node:assert/strict";
import test from "node:test";
import sitemap from "../../src/app/sitemap";
import robots from "../../src/app/robots";

test("no sitemap URL is blocked by robots.txt, and none is listed twice", () => {
  const urls = sitemap().map((e) => new URL(e.url).pathname);
  const rules = robots().rules;
  const disallow = (Array.isArray(rules) ? rules : [rules]).flatMap((r) => (Array.isArray(r.disallow) ? r.disallow : r.disallow ? [r.disallow] : []));
  const blocked = urls.filter((p) => disallow.some((d) => (d.endsWith("/") ? p.startsWith(d) : p === d || p.startsWith(`${d}/`))));
  assert.deepEqual(blocked, [], `Blocked by robots.txt but listed in the sitemap: ${blocked.join(", ")}`);
  assert.equal(new Set(urls).size, urls.length);
});

test("the sitemap lists the developer platform pages", () => {
  const urls = new Set(sitemap().map((e) => new URL(e.url).pathname));
  for (const p of ["/console", "/console/contact-sales", "/docs/pricing", "/docs/sdks/python", "/docs/api-reference"]) {
    assert.ok(urls.has(p), `${p} missing from sitemap`);
  }
  assert.ok(!urls.has("/groundline/workflow"), "redirect-only routes stay out of the sitemap");
});
