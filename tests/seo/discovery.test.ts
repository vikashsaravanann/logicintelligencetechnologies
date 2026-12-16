import test from "node:test";
import assert from "node:assert/strict";
import { LLMS_DOCS, buildLlmsDoc, buildLlmsFull, buildLlmsIndex } from "../../src/lib/seo/llms.ts";
import { QUICK_ANSWERS } from "../../src/lib/seo/quick-answers.ts";
import { jobPostings, serviceOfferCatalog, productNode, founderNode, organizationNode } from "../../src/lib/seo/schema.ts";
import { generateBreadcrumbJsonLd, isBreadcrumbEligible } from "../../src/lib/seo/breadcrumb-routes.ts";
import { clampDescription } from "../../src/lib/seo/metadata.ts";
import { SERVICE_STARTER_PLANS, SERVICE_COUNT } from "../../src/config/catalog.ts";
import { OPEN_ROLES } from "../../src/data/jobsRolesData.ts";
import { productsData } from "../../src/data/productsData.ts";
import { createBreaker } from "../../src/lib/resilience/circuit-breaker.ts";

const FORBIDDEN = [/pvt\.?\s*ltd/i, /private limited/i, /(?<!no )free (demo|trial)/i, /razorpay/i, /github\.com/i, /eachanari/i, /641021/, /\bvoice shield\b/i, /\/resources\b/];

test("AI knowledge files contain no banned or private text", () => {
  const all = buildLlmsIndex() + buildLlmsFull();
  for (const re of FORBIDDEN) assert.doesNotMatch(all, re, `found ${re}`);
});

test("AI knowledge files list every service, product and role", () => {
  const full = buildLlmsFull();
  for (const p of SERVICE_STARTER_PLANS) assert.ok(full.includes(p.name), p.name);
  for (const p of productsData) assert.ok(full.includes(p.name), p.name);
  for (const r of OPEN_ROLES) assert.ok(full.includes(r.title), r.title);
  for (const d of LLMS_DOCS) assert.ok(buildLlmsDoc(d).startsWith("# "), d);
  assert.ok(buildLlmsIndex().startsWith("# Logic Intelligence Technologies\n\n> "));
});

test("quick answers are short, citable passages", () => {
  for (const { q, a } of QUICK_ANSWERS) {
    const words = a.split(/\s+/).length;
    assert.ok(words >= 25 && words <= 80, `${q}: ${words} words`);
  }
});

test("structured data: jobs, offers, products, founder", () => {
  const jobs = jobPostings();
  assert.equal(jobs.length, OPEN_ROLES.length);
  for (const j of jobs) {
    assert.ok(j.datePosted && j.validThrough && j.hiringOrganization && j.jobLocation, j.title);
  }
  assert.equal(jobPostings(new Set([OPEN_ROLES[0].id])).length, OPEN_ROLES.length - 1);
  assert.equal(serviceOfferCatalog().itemListElement.length, SERVICE_COUNT);
  for (const p of productsData) assert.equal(productNode(p.slug)?.name, p.name);
  const founder = founderNode() as { hasOccupation: Array<{ name: string }> };
  assert.ok(founder.hasOccupation.some((o) => /Coimbatore Startup Community/.test(o.name)));
  const org = organizationNode() as { address: Record<string, string> };
  assert.equal(org.address.streetAddress, undefined);
  assert.equal(org.address.postalCode, undefined);
});

test("breadcrumbs: public pages only, and every crumb points at a real section", () => {
  for (const p of ["/admin", "/admin/x", "/staff/a", "/profile", "/quotation/t", "/pay/r", "/support/123", "/", "/login", "/logic/new", "/logic/chat/123"]) {
    assert.equal(isBreadcrumbEligible(p), false, p);
  }
  for (const p of ["/logic", "/services", "/services/full-stack-development", "/support", "/jobs/apply/cto", "/partners/csc-circle", "/payments-guide"]) {
    assert.equal(isBreadcrumbEligible(p), true, p);
  }
  const careers = generateBreadcrumbJsonLd("/jobs/apply/cto").itemListElement.map((i) => i.item);
  assert.ok(careers.every((u) => !u.includes("/careers") && !u.endsWith("/jobs/apply")));
  const idx = buildLlmsIndex();
  assert.ok(idx.includes("/logic") && idx.includes("Logic Super Intelligence") && idx.includes("/sitemap.xml") && idx.includes("/robots.txt"));
});

test("meta descriptions are clamped to 160 characters", () => {
  assert.ok(clampDescription("word ".repeat(80)).length <= 160);
  assert.equal(clampDescription("Short."), "Short.");
});

test("circuit breaker opens after the threshold and never blocks before it", async () => {
  const b = createBreaker(`test-${Date.now()}`, { threshold: 3, windowSec: 60, openSec: 30 });
  assert.equal(await b.isOpen(), false);
  await b.recordFailure();
  await b.recordFailure();
  assert.equal(await b.isOpen(), false);
  await b.recordFailure();
  assert.equal(await b.isOpen(), true);
});
