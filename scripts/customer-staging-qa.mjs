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
const LOCAL_BASE = ["localhost", "127.0.0.1"].includes(new URL(BASE).hostname);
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
  "/status",
];

async function main() {
  const browser = await chromium.launch({ headless: true });
  const results = [];
  for (const vp of [
    { name: "small-phone", width: 320, height: 740 },
    { name: "phone-375", width: 375, height: 812 },
    { name: "phone-390", width: 390, height: 844 },
    { name: "tablet", width: 768, height: 1024 },
    { name: "laptop", width: 1280, height: 800 },
    { name: "desktop", width: 1440, height: 900 },
    { name: "full-hd-tv", width: 1920, height: 1080 },
    { name: "4k-tv", width: 3840, height: 2160 },
  ]) {
    const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
    for (const path of ROUTES) {
      const pageErrors = [];
      const consoleErrors = [];
      const failedResponses = [];
      const onPageError = (error) => pageErrors.push(error.message);
      const onResponse = (response) => {
        if (response.status() < 400) return;
        const url = response.url();
        if (LOCAL_BASE && url.includes("/_vercel/")) return;
        failedResponses.push(`${response.status()} ${url}`);
      };
      const onConsole = (message) => {
        const text = message.text();
        if (LOCAL_BASE && text.includes("/_vercel/")) return;
        if (
          text.startsWith("Failed to load resource:") &&
          /server responded with a status of \d+/.test(text)
        ) {
          return;
        }
        if (message.type() === "error") consoleErrors.push(text);
      };
      page.on("pageerror", onPageError);
      page.on("response", onResponse);
      page.on("console", onConsole);
      try {
        const res = await page.goto(`${BASE}${path}`, {
          waitUntil: "domcontentloaded",
          timeout: 25_000,
        });
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 2,
        );
        results.push({
          viewport: vp.name,
          path,
          status: res?.status() ?? 0,
          horizontalOverflow: overflow,
          pageErrors,
          consoleErrors,
          failedResponses,
        });
      } finally {
        page.off("pageerror", onPageError);
        page.off("response", onResponse);
        page.off("console", onConsole);
      }
    }
    await page.close();
  }
  await browser.close();
  console.log(JSON.stringify(results, null, 2));
  const broken = results.filter(
    (r) =>
      r.status < 200 ||
      r.status >= 400 ||
      r.horizontalOverflow ||
      r.pageErrors.length > 0 ||
      r.consoleErrors.length > 0 ||
      r.failedResponses.length > 0,
  );
  if (broken.length > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
