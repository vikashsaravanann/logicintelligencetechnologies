import { test } from "node:test";
import assert from "node:assert/strict";
import { getServicePlan } from "../../src/config/catalog";
import { WEBSITE_REPAIRS, getWebsiteRepair, repairPaidAfter, repairPricePaise, repairUsd } from "../../src/config/website-repair";
import { findForeignLinks } from "../../src/lib/repair/foreign-links";
import { CANONICAL_SERVICES_CATALOG } from "../../src/lib/quotations/catalog-seed-data";
import { buildLlmsDoc } from "../../src/lib/seo/llms";
import sitemap from "../../src/app/sitemap";

test("a repair costs ₹999 for the first hour and ₹500 for every further hour", () => {
  assert.equal(repairPricePaise(1), 99_900);
  assert.equal(repairPricePaise(2), 149_900);
  assert.equal(repairPricePaise(5), 299_900);
  assert.equal(repairPricePaise(13), 699_900);
  for (const bad of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, 41]) assert.throws(() => repairPricePaise(bad), RangeError);
});

test("every listed repair has a unique slug and exactly the calculated price", () => {
  assert.equal(new Set(WEBSITE_REPAIRS.map((r) => r.slug)).size, WEBSITE_REPAIRS.length);
  for (const r of WEBSITE_REPAIRS) {
    assert.ok(Number.isInteger(r.pricePaise) && r.pricePaise > 0, r.slug);
    if (r.hours !== null) assert.equal(r.pricePaise, repairPricePaise(r.hours), r.slug);
  }
  assert.equal(getWebsiteRepair("website-down")?.pricePaise, getServicePlan("web-deployment")?.startingPricePaise);
  assert.equal(getWebsiteRepair("casino-links")?.pricePaise, 699_900);
});

test("repairs below ₹5,000 are paid afterwards, larger ones half before", () => {
  assert.equal(repairPaidAfter(499_999), true);
  assert.equal(repairPaidAfter(500_000), false);
  assert.deepEqual(WEBSITE_REPAIRS.filter((r) => !repairPaidAfter(r.pricePaise)).map((r) => r.slug), ["casino-links"]);
});

test("abroad a repair costs at least $25", () => {
  assert.equal(repairUsd(99_900), "$25");
  assert.equal(repairUsd(199_900), "$25");
  assert.equal(repairUsd(249_900), "$29.99");
  assert.equal(repairUsd(699_900), "$82");
});

test("the link checker finds betting links and leaves normal links alone", () => {
  const html = `
    <a href="https://www.facebook.com/ourhotel">Facebook</a>
    <a href="https://calendly.com/hotel">Book a slot</a>
    <a href="https://alphabet-school.in">Alphabet School</a>
    <div style="display:none"><a href="https://casino50.com/">best casino</a> <a href='https://www.1xbet-si.si/'>1xbet</a></div>
    <a href=https://example.org/page>Online slots</a>
    <a href="/es/casinos/pagar-casino">pagar</a>`;
  const r = findForeignLinks(html);
  assert.equal(r.checked, 7);
  assert.deepEqual(r.links.map((l) => l.host), ["casino50.com", "1xbet-si.si", "example.org", "this website"]);
});

test("the link checker copes with empty, broken and very large input", () => {
  assert.deepEqual(findForeignLinks(""), { checked: 0, links: [] });
  assert.deepEqual(findForeignLinks("<a <a href=").links, []);
  const start = Date.now();
  const big = findForeignLinks(`<p>${"<a href='https://good.example/x'>good</a> text ".repeat(40_000)}</p><a href="https://bet-win.casino">x</a>`);
  assert.ok(Date.now() - start < 2_000);
  assert.equal(big.links.length, 1);
});

test("the repair prices are connected to the quotation catalogue, the AI files and the sitemap", () => {
  const item = CANONICAL_SERVICES_CATALOG.find((s) => s.service_code === "QA-09");
  assert.equal(item?.default_unit_price_paise, 99_900);
  const pricing = buildLlmsDoc("pricing");
  assert.match(pricing, /Website repair/);
  assert.match(pricing, /₹6,999/);
  const urls = sitemap().map((e) => new URL(e.url).pathname);
  assert.ok(urls.includes("/services/website-repair"));
  assert.ok(urls.includes("/services/website-repair/casino-links"));
});
