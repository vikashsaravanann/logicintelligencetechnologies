#!/usr/bin/env node
/**
 * Post-deploy IndexNow submission script for Bing, ChatGPT Search, Yandex & Seznam.
 * Reads live sitemap.xml and submits all canonical URLs to https://api.indexnow.org/indexnow.
 */
const HOST = "www.logicintelligencetechnologies.in";
const KEY = "7f9b2c4e8a1d6f0395c2e7b4a8d10e63";
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;

async function main() {
  const sitemapRes = await fetch(`https://${HOST}/sitemap.xml`);
  if (!sitemapRes.ok) {
    throw new Error(`Failed to fetch sitemap.xml: ${sitemapRes.status}`);
  }
  const xml = await sitemapRes.text();
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  if (urls.length === 0) {
    throw new Error("No URLs found in sitemap.xml");
  }

  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      host: HOST,
      key: KEY,
      keyLocation: KEY_LOCATION,
      urlList: urls.slice(0, 10000),
    }),
  });

  const text = await res.text();
  console.log(`IndexNow submitted ${urls.length} URLs -> HTTP ${res.status}`, text || "(OK)");
  if (!res.ok) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
