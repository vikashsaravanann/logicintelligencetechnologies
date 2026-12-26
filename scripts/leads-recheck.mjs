// Opens every website of the Leads Sheet again, as a phone does, and looks whether its fault is still there.
// This repository and its logs are public. The script prints only numbers: never a name, an address or a finding.
import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { closedForPrograms, judge, LINKS, PLACES } from "./leads-recheck/judge.mjs";

const SITE = process.env.SITE ?? "https://www.logicintelligencetechnologies.in", SECRET = process.env.SECRET ?? "", AT_ONCE = Number(process.env.AT_ONCE ?? 8), LIMIT = Number(process.env.LIMIT ?? 0);
const API = `${SITE}/api/cron/leads-recheck`, HEAD = { authorization: `Bearer ${SECRET}`, "content-type": "application/json" };
const UA = "Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36 LIT-site-check/1.0 (+https://www.logicintelligencetechnologies.in)";
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: UA, locale: "en-IN" };
const HEAVY = /\.(mp4|webm|mov|m4v|avi|mp3|pdf)(\?|$)|youtube|ytimg|googlevideo|vimeo|facebook\.(com|net)|fbcdn|doubleclick|google-analytics|googletagmanager|googlesyndication|hotjar|clarity\.ms|tawk\.to|intercom|google\.com\/maps|maps\.g|cdninstagram|elfsight|tiktok/i;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// The next two functions run inside the visited page.
const LOOK = () => {
  const get = (s, a) => document.querySelector(s)?.getAttribute(a) ?? null, text = document.body?.innerText ?? "";
  return { title: document.title, desc: get('meta[name="description" i]', "content"), robots: [...document.querySelectorAll('meta[name="robots" i],meta[name="googlebot" i]')].map((m) => m.content).join(" | "), viewport: get('meta[name="viewport" i]', "content"), gen: get('meta[name="generator" i]', "content"), width: document.documentElement.scrollWidth, textLen: text.length, text: text.replace(/\s+/g, " ").slice(0, 2500), sheets: [...document.querySelectorAll('link[rel~="stylesheet" i]')].filter((l) => !l.sheet).length };
};
const COUNT = ({ k, link, text, urls = [] }) => {
  const dec = (s) => { try { return decodeURIComponent(s ?? ""); } catch { return s ?? ""; } }, digits = (s) => dec(s).split("?")[0].replace(/\D/g, ""), all = (s) => [...document.querySelectorAll(s)];
  const words = (test) => { const w = document.createTreeWalker(document.body ?? document.documentElement, NodeFilter.SHOW_TEXT); let n = 0, x; while ((x = w.nextNode())) if (!/^(script|style|noscript)$/i.test(x.parentElement?.tagName ?? "script") && test(x.nodeValue)) n++; return n; };
  const mails = all('a[href^="mailto:" i]').map((a) => dec(a.getAttribute("href")).slice(7).split("?")[0].trim().toLowerCase()), want = dec(link ?? text ?? "").trim().toLowerCase();
  if (k.startsWith("tel_")) return all('a[href^="tel:" i],a[href^="callto:" i]').filter((a) => digits(a.getAttribute("href").replace(/^[a-z]+:/i, "")) === digits(link)).length;
  if (k === "mail_dead") return mails.filter((m) => m.includes(want)).length + words((v) => v.toLowerCase().includes(want));
  if (k === "mail_text") return words((v) => v.toLowerCase().includes(want));
  if (k.startsWith("mail_")) return mails.filter((m) => m === want).length;
  if (k === "lorem") return words((v) => /lorem ipsum|dolor sit amet|dolorem ipsum/i.test(v));
  if (k === "text" || k === "moji") { let re; try { re = new RegExp(link ?? text, "i"); } catch { return words((v) => v.toLowerCase().includes(want)); } return words((v) => re.test(v)); }
  if (k.startsWith("wa_")) return all("a").filter((a) => dec(a.getAttribute("href")).toLowerCase() === want || (a.href && dec(a.href).toLowerCase() === want)).length;
  if (k === "form_vendor") return all("form").filter((f) => (f.getAttribute("action") ?? "").includes((link ?? "").slice(0, 60))).length;
  if (k === "broken") return all("img").filter((i) => i.complete && !i.naturalWidth && (i.currentSrc || i.src)).length;
  if (k === "spam") return all("a[href]").filter((a) => urls.some((h) => a.href.toLowerCase().includes(h.toLowerCase()))).length;
  if (k === "flash") return all("object,embed").filter((o) => /\.swf|shockwave/i.test(o.outerHTML)).length;
  return all("a").filter((a) => urls.some((u) => a.href.replace(/\/$/, "") === u.replace(/\/$/, ""))).length;
};
const scroll = (p) => p.evaluate(async () => { for (let y = 0; y < Math.min(document.body.scrollHeight, 9000); y += 700) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 90)); } scrollTo(0, 0); }).catch(() => {});

async function visit(browser, { id, url, probe }) {
  const start = url || `http://${id}/`, host = probe.host || new URL(start).hostname, seen = { places: 0, complete: true };
  const robots = await fetch(`https://${host}/robots.txt`, { signal: AbortSignal.timeout(12_000), headers: { "user-agent": UA } }).then((r) => (r.ok ? r.text() : "")).catch(() => "");
  if (closedForPrograms(robots.slice(0, 200_000))) return { ...seen, refused: true };

  if (probe.k.startsWith("cert_")) {
    const c = await browser.newContext(PHONE);
    try { const p = await c.newPage(); await p.goto(`https://${host}/`, { waitUntil: "domcontentloaded", timeout: 35_000 }); seen.cert = "fine"; }
    catch (e) { if (/ERR_CERT|ERR_SSL/.test(e.message)) seen.cert = "warning"; else seen.error = "other"; }
    finally { await c.close().catch(() => {}); }
    return seen;
  }
  const c = await browser.newContext({ ...PHONE, ignoreHTTPSErrors: true });
  try {
    await c.route("**/*", (r) => (r.request().resourceType() === "media" || HEAVY.test(r.request().url()) ? r.abort() : r.continue()).catch(() => {}));
    const p = await c.newPage(); p.on("dialog", (d) => d.dismiss().catch(() => {}));
    if (probe.k === "slow") {
      // The same line as Google's phone test: 1.6 Mbit/s, 150 ms, a processor four times slower.
      const s = await c.newCDPSession(p); await s.send("Network.enable"); await s.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 200_000, uploadThroughput: 93_750 }); await s.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      await p.addInitScript(() => { window.__lcp = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp = e.startTime; }).observe({ type: "largest-contentful-paint", buffered: true }); });
    }
    const first = probe.k === "only_http" || probe.k === "noredirect" ? `http://${host}/` : start;
    const r = await p.goto(first, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await p.waitForLoadState("load", { timeout: probe.k === "slow" ? 60_000 : 25_000 }).catch(() => {}); await wait(3000);
    Object.assign(seen, { status: r?.status() ?? 0, final: p.url(), header: (await r?.allHeaders().catch(() => ({})))?.["x-robots-tag"] ?? null }, await p.evaluate(LOOK));
    if (probe.k === "slow") seen.lcp = await p.evaluate(() => window.__lcp);
    seen.sameHost = new URL(p.url()).hostname.replace(/^www\./, "") === new URL(start).hostname.replace(/^www\./, "");
    if (PLACES.test(probe.k) || LINKS.test(probe.k)) {
      await scroll(p); await wait(500); seen.places = await p.evaluate(COUNT, probe);
      if (!seen.places && probe.contact) {
        const q = await p.goto(probe.contact, { waitUntil: "load", timeout: 40_000 }).catch(() => null);
        if (q && q.status() < 400) { await wait(2000); await scroll(p); seen.places = await p.evaluate(COUNT, probe); } else if (probe.where === "contact page") seen.complete = false;
      }
    }
    if (LINKS.test(probe.k)) { seen.codes = []; for (const u of (probe.urls ?? []).slice(0, 4)) seen.codes.push(await c.request.get(u, { timeout: 20_000, ignoreHTTPSErrors: true }).then((x) => x.status()).catch(() => 0)); }
  } catch (e) { seen.error = /ERR_NAME_NOT_RESOLVED/.test(e.message) ? "name" : "other"; }
  finally { await c.close().catch(() => {}); }
  return seen;
}

async function run(browser, leads) {
  const out = []; let i = 0;
  await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    while (i < leads.length) {
      const lead = leads[i++];
      const seen = await Promise.race([visit(browser, lead).catch(() => ({ error: "other" })), wait(180_000).then(() => ({ error: "other" }))]);
      out.push({ id: lead.id, ...judge(lead.probe, seen) });
      if (out.length % 50 === 0) console.log(`${out.length} of ${leads.length} looked at`);
    }
  }));
  return out;
}

async function readList() {
  if (process.env.LIST_FILE) return JSON.parse(readFileSync(process.env.LIST_FILE, "utf8")); // a trial on my own computer
  if (!SECRET) { console.log("::error::No secret for the website is set in GitHub."); process.exit(1); }
  const answer = await fetch(API, { headers: HEAD });
  if (!answer.ok) { console.log(`::error::The list could not be read (HTTP ${answer.status}).`); process.exit(1); }
  return (await answer.json()).leads;
}
const list0 = await readList(), leads = LIMIT ? list0.slice(0, LIMIT) : list0;
console.log(`${leads.length} websites to look at`);
const browser = await chromium.launch({ channel: "chrome", headless: true });
const results = new Map((await run(browser, leads)).map((r) => [r.id, r]));
// A website that did not open gets a second chance, one after the other.
const again = leads.filter((l) => results.get(l.id)?.state === "Does not open");
if (again.length) { console.log(`${again.length} once more`); await wait(20_000); for (const r of await run(browser, again)) results.set(r.id, r); }
await browser.close();
const list = [...results.values()], count = {}; for (const r of list) count[r.state] = (count[r.state] ?? 0) + 1;
console.log(Object.entries(count).map(([k, n]) => `${k}: ${n}`).join(" | "));
if (process.env.OUT_FILE) { writeFileSync(process.env.OUT_FILE, JSON.stringify(list)); process.exit(0); }
// When most websites do not open, the connection of this machine is the problem, not the websites.
if ((count["Does not open"] ?? 0) > list.length / 3) { console.log("::error::Too many websites did not open. Nothing was stored."); process.exit(1); }
for (let i = 0; i < list.length; i += 300) {
  const r = await fetch(API, { method: "POST", headers: HEAD, body: JSON.stringify({ results: list.slice(i, i + 300) }) });
  if (!r.ok) { console.log(`::error::The results could not be stored (HTTP ${r.status}).`); process.exit(1); }
}
console.log("Stored in the Leads Sheet.");
