import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { closedForPrograms, judge } from "../../scripts/leads-recheck/judge.mjs";

type Seen = Record<string, unknown>;
const page: Seen = { status: 200, final: "https://example.test/", title: "Example Hotel", desc: "A hotel", text: "Welcome to our hotel. ".repeat(40), textLen: 2400, robots: "", header: null, viewport: "width=device-width", gen: "WordPress 6.8", width: 390, sheets: 0, places: 0, complete: true, sameHost: true };
const state = (k: string, seen: Seen, probe: Seen = {}) => judge({ k, ...probe }, { ...page, ...seen }).state;

test("a fault that is still in the page is found again", () => {
  assert.equal(state("cert_expired", { cert: "warning" }), "Still there");
  assert.equal(state("tel_other", { places: 1 }), "Still there");
  assert.equal(state("noindex", { robots: "NOINDEX,NOFOLLOW" }), "Still there");
  assert.equal(state("noindex", { header: "noindex" }), "Still there");
  assert.equal(state("nomobile", { viewport: null, width: 980 }), "Still there");
  assert.equal(state("only_http", { final: "http://example.test/" }), "Still there");
  assert.equal(state("down", { text: "Error establishing a database connection", textLen: 41 }, { text: "Error establishing a database connection" }), "Still there");
  assert.equal(state("nav404", { places: 2, codes: [404, 200] }), "Still there");
  assert.equal(state("taken", { title: "Slot Gacor Hari Ini" }), "Still there");
  assert.equal(state("slow", { lcp: 9100 }), "Still there");
  assert.equal(state("noopen", { error: "name" }), "Still there");
  assert.equal(state("down", { error: "other" }), "Still there");
  assert.equal(state("building", { status: 503, title: "Maintenance", text: "We will be back soon", textLen: 21 }, { text: "We will be back soon" }), "Still there");
  assert.equal(state("nav404", { places: 1, codes: [403] }), "Still there");
});

test("a repair is only believed when the page really opened", () => {
  assert.equal(state("cert_expired", { cert: "fine" }), "Repaired");
  assert.equal(state("tel_other", {}), "Repaired");
  assert.equal(state("noindex", { robots: "index, follow" }), "Repaired");
  assert.equal(state("down", {}, { text: "Error establishing a database connection" }), "Repaired");
  assert.equal(state("nav404", { places: 2, codes: [200, 301] }), "Repaired");
  // The same pages behind a robot check, half loaded or empty: nobody may call that repaired.
  assert.equal(state("tel_other", { title: "Just a moment...", text: "", textLen: 0, status: 403 }), "Not clear");
  assert.equal(state("noindex", { title: "Attention Required! | Cloudflare" }), "Not clear");
  assert.equal(state("tel_other", { complete: false }), "Not clear");
  assert.equal(state("lorem", { text: "", textLen: 0 }), "Not clear");
  assert.equal(state("nav404", { places: 2, codes: [200, 0] }), "Not clear");
  assert.equal(state("building", { title: "Airtel found this site dangerous!" }), "Not clear");
  assert.equal(state("tel_other", { refused: true }), "Not clear");
  assert.equal(state("taken", {}), "Not clear");
  assert.equal(state("something_new", {}), "Not clear");
});

test("a website that is gone says so", () => {
  assert.equal(judge({ k: "tel_other" }, { error: "name" }).note, "The web address does not exist any more.");
  assert.equal(state("cert_name", { error: "other", cert: undefined }), "Does not open");
  assert.equal(state("tel_other", { status: 502 }), "Does not open");
});

test("robots.txt is respected", () => {
  assert.equal(closedForPrograms("User-agent: *\nDisallow: /"), true);
  assert.equal(closedForPrograms("User-agent: *\nDisallow: /wp-admin/\nAllow: /wp-admin/admin-ajax.php"), false);
  assert.equal(closedForPrograms("User-agent: GPTBot\nDisallow: /\n\nUser-agent: *\nDisallow:"), false);
  assert.equal(closedForPrograms("User-agent: GPTBot\nUser-agent: *\nDisallow: /"), true);
  assert.equal(closedForPrograms("User-agent: *\nDisallow: /\nAllow: /"), false);
  assert.equal(closedForPrograms(""), false);
  assert.equal(closedForPrograms("<!doctype html><html>not a robots file</html>"), false);
});

test("the public log and the workflow give nothing away", () => {
  const script = readFileSync("scripts/leads-recheck.mjs", "utf8"), flow = readFileSync(".github/workflows/leads-recheck.yml", "utf8");
  // Only these values may be printed: numbers, a status code and the four states.
  const allowed = new Set(["out.length", "leads.length", "again.length", "answer.status", "r.status", "k", "n"]);
  const printed = [...script.matchAll(/console\.\w+\((.*?)\);/g)].map((m) => m[1]);
  assert.ok(printed.length >= 8);
  for (const p of printed) {
    assert.match(p, /^(["`]|Object\.entries\(count\))/, p);
    for (const v of p.matchAll(/\$\{([^}]*)\}/g)) assert.ok(allowed.has(v[1]), v[1]);
  }
  assert.doesNotMatch(flow, /upload-artifact|\bcat\b|set -x/);
  const route = readFileSync("src/app/api/cron/leads-recheck/route.ts", "utf8");
  assert.match(route, /\.select\("id, url, probe"\)/); // no names, emails or phone numbers leave the server
  assert.equal((route.match(/if \(!isScheduledCall\(request\)\) return answer\(\{ error: "Unauthorized" \}, 401\);/g) ?? []).length, 2);
});
