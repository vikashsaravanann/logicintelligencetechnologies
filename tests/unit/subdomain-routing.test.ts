import assert from "node:assert/strict";
import test from "node:test";
import { resolveSubdomainPath } from "../../src/lib/routing/subdomain-routing";

test("product subdomains rewrite roots and nested paths to their own sections", () => {
  const cases = [
    ["console.logicintelligencetechnologies.in", "/", "/console"],
    ["console.logicintelligencetechnologies.in", "/keys", "/console/keys"],
    ["docs.logicintelligencetechnologies.in", "/", "/docs"],
    ["docs.logicintelligencetechnologies.in", "/api/chat", null],
    ["ai.logicintelligencetechnologies.in", "/", "/logic"],
    ["status.logicintelligencetechnologies.in", "/", "/status"],
    ["groundline.logicintelligencetechnologies.in", "/", "/groundline"],
    ["api.logicintelligencetechnologies.in", "/", "/api/v1"],
    ["api.logicintelligencetechnologies.in", "/v1", "/api/v1"],
    ["api.logicintelligencetechnologies.in", "/v1/models", "/api/v1/models"],
    ["logic.logicintelligencetechnologies.in", "/", "/logic"],
    ["logicvoice.logicintelligencetechnologies.in", "/", "/logicvoice"],
    ["logicvoice.logicintelligencetechnologies.in", "/features", "/logicvoice/features"],
  ] as const;

  for (const [host, path, expected] of cases) {
    assert.equal(resolveSubdomainPath(host, path), expected, `${host}${path}`);
  }
});

test("subdomain rewrites avoid duplicated prefixes and preserve canonical paths", () => {
  assert.equal(
    resolveSubdomainPath("console.logicintelligencetechnologies.in", "/console/keys"),
    null,
  );
  assert.equal(
    resolveSubdomainPath("docs.logicintelligencetechnologies.in", "/docs/api"),
    null,
  );
  assert.equal(
    resolveSubdomainPath("www.logicintelligencetechnologies.in", "/console"),
    null,
  );
  assert.equal(
    resolveSubdomainPath("other.example", "/console"),
    null,
  );
});

test("subdomain rewrites leave framework, auth, API, and static paths untouched", () => {
  const untouched = [
    "/_next/static/chunk.js",
    "/api/health",
    "/auth/callback",
    "/login",
    "/robots.txt",
    "/sitemap.xml",
    "/assets/logo.svg",
    "/fonts/brand.woff",
    "/fonts/brand.ttf",
    "/favicon.ico",
  ];

  for (const path of untouched) {
    assert.equal(
      resolveSubdomainPath("docs.logicintelligencetechnologies.in", path),
      null,
      path,
    );
  }
});

test("subdomain parsing accepts ports and rejects malformed host headers", () => {
  assert.equal(
    resolveSubdomainPath("groundline.logicintelligencetechnologies.in:443", "/features"),
    "/groundline/features",
  );
  assert.equal(resolveSubdomainPath("https://docs.logicintelligencetechnologies.in", "/"), null);
  assert.equal(
    resolveSubdomainPath("attacker@docs.logicintelligencetechnologies.in", "/"),
    null,
  );
});
