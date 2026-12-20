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

test("links to another section from a section subdomain go to that section's own subdomain", async () => {
  const { resolveCrossSectionRedirect } = await import("../../src/lib/routing/subdomain-routing");
  const d = "logicintelligencetechnologies.in";
  assert.equal(resolveCrossSectionRedirect(`console.${d}`, "/docs/api"), `https://docs.${d}/docs/api`);
  assert.equal(resolveCrossSectionRedirect(`console.${d}`, "/logic/plans"), `https://logic.${d}/logic/plans`);
  assert.equal(resolveCrossSectionRedirect(`docs.${d}`, "/console/contact-sales"), `https://console.${d}/console/contact-sales`);
  assert.equal(resolveCrossSectionRedirect(`logic.${d}`, "/docs"), `https://docs.${d}/docs`);
  assert.equal(resolveCrossSectionRedirect(`console.${d}`, "/keys"), null, "own section paths still rewrite");
  assert.equal(resolveCrossSectionRedirect(`console.${d}`, "/console/keys"), null);
  assert.equal(resolveCrossSectionRedirect(`ai.${d}`, "/logic/new"), null, "ai.* owns /logic");
  assert.equal(resolveCrossSectionRedirect(`logicvoice.${d}`, "/logicvoice/features"), null);
  assert.equal(resolveCrossSectionRedirect(`www.${d}`, "/docs"), null, "www serves every section");
  assert.equal(resolveCrossSectionRedirect(`api.${d}`, "/docs"), null);
});

test("main-site pages linked from a section open on www, section-owned names stay local", async () => {
  const { resolveCrossSectionRedirect } = await import("../../src/lib/routing/subdomain-routing");
  const d = "logicintelligencetechnologies.in";
  assert.equal(resolveCrossSectionRedirect(`console.${d}`, "/pricing"), `https://www.${d}/pricing`);
  assert.equal(resolveCrossSectionRedirect(`logic.${d}`, "/privacy"), `https://www.${d}/privacy`);
  assert.equal(resolveCrossSectionRedirect(`logic.${d}`, "/settings/account"), `https://www.${d}/settings/account`);
  assert.equal(resolveCrossSectionRedirect(`docs.${d}`, "/pricing"), null, "docs has its own pricing page");
  assert.equal(resolveCrossSectionRedirect(`logicvoice.${d}`, "/docs"), null, "logicvoice has its own docs");
  assert.equal(resolveCrossSectionRedirect(`groundline.${d}`, "/about"), null);
  assert.equal(resolveCrossSectionRedirect(`console.${d}`, "/unknown-page"), null);
});
