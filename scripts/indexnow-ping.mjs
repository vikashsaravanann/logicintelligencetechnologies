#!/usr/bin/env node
/**
 * Tells IndexNow (Bing, Yandex, Seznam, Naver and partners) that the site's public
 * URLs changed, so they re-crawl within minutes instead of days. Run after a
 * production deploy. The key is public by design: it lives at /indexnow-key.txt.
 */
const SITE = (process.env.SMOKE_TEST_BASE_URL || "https://www.logicintelligencetechnologies.in").replace(/\/$/, "");
const KEY = "1fdf9bb210c7246b87799e5d4c7edcd4";

const res = await fetch(`${SITE}/sitemap.xml`, { signal: AbortSignal.timeout(15000) });
if (!res.ok) {
  console.error(`sitemap fetch failed: ${res.status}`);
  process.exit(1);
}
const urls = [...(await res.text()).matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);

const body = {
  host: new URL(SITE).host,
  key: KEY,
  keyLocation: `${SITE}/indexnow-key.txt`,
  urlList: urls.slice(0, 10000),
};
const ping = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify(body),
  signal: AbortSignal.timeout(20000),
});
// 200/202 = accepted. Anything else is reported but never fails a deploy.
console.log(`IndexNow: ${ping.status} for ${urls.length} URLs`);
