/**
 * Synthetic "New Customer" Staging QA Script (`Director + Second Pair of Eyes` pattern).
 * Uses strictly synthetic non-production test inputs (never real client accounts/secrets)
 * to exercise critical journeys & report friction across desktop and mobile viewports.
 *
 * Usage:
 *   QA_BASE_URL=https://www.logicintelligencetechnologies.in npx tsx scripts/customer-staging-qa.mjs
 */

import { chromium } from "@playwright/test";

const BASE = (process.env.QA_BASE_URL || "http://127.0.0.1:3000").replace(/\/$/, "");
const ROUTES = [
  "/",
  "/services",
  "/pricing",
  "/book-consultation",
  "/logic",
  "/settings/connectors",
  "/verify",
  "/console",
  "/docs",
  "/docs/api",
  "/docs/auth",
  "/docs/quickstart",
  "/docs/mcp",
  "/v1/models",
];

async function main() {
  const browser = await chromium.launch({ headless: true });
  const results = [];
  for (const vp of [
    { name: "phone", width: 390, height: 844 },
    { name: "tablet", width: 768, height: 1024 },
    { name: "laptop", width: 1280, height: 800 },
    { name: "desktop", width: 1440, height: 900 },
    { name: "full-hd-tv", width: 1920, height: 1080 },
    { name: "4k-tv", width: 3840, height: 2160 },
  ]) {
    const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    for (const path of ROUTES) {
      const res = await page.goto(`${BASE}${path}`, { waitUntil: "domcontentloaded", timeout: 25_000 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
      results.push({
        viewport: vp.name,
        path,
        status: res?.status() ?? 0,
        horizontalOverflow: overflow,
        pageErrors: errors.length,
      });
    }
    await page.close();
  }
  await browser.close();
  console.log(JSON.stringify(results, null, 2));
  const broken = results.filter((r) => r.status >= 500 || r.horizontalOverflow || r.pageErrors > 0);
  if (broken.length > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
