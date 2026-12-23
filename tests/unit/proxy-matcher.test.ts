import assert from "node:assert/strict";
import test from "node:test";
import { config } from "../../src/proxy";
import { PROTECTED_PREFIXES, PUBLIC_MARKETING_PREFIXES } from "../../src/lib/routing/public-paths";

type Entry = { source: string; has?: Array<{ type: string; value: string }>; missing?: Array<{ type: string; value: string }> };
const entries = config.matcher as unknown as Entry[];
const SECTION = /^(?:api|console|docs|ai|status|groundline|logic|logicvoice)\.logicintelligencetechnologies\.in$/;

/** Does the proxy run for this host + path? (Next anchors both the source and host patterns.) */
function runs(host: string, path: string): boolean {
  return entries.some((e) => {
    const hostOk =
      (e.has ?? []).every((h) => new RegExp(`^${h.value}$`).test(host)) &&
      (e.missing ?? []).every((h) => !new RegExp(`^${h.value}$`).test(host));
    return hostOk && new RegExp(`^${e.source}$`).test(path);
  });
}

test("section subdomains still run the proxy on every page (they are rewritten)", () => {
  for (const host of ["docs.logicintelligencetechnologies.in", "api.logicintelligencetechnologies.in", "logicvoice.logicintelligencetechnologies.in"]) {
    assert.ok(SECTION.test(host));
    for (const p of ["/", "/about", "/v1/models", "/quickstart"]) assert.equal(runs(host, p), true, `${host}${p}`);
  }
});

test("on www the proxy skips cached marketing pages, /api and metadata files", () => {
  const www = "www.logicintelligencetechnologies.in";
  for (const p of ["/", "/api/logic/chat", "/api/omnichannel/instagram", "/sitemap.xml", "/robots.txt", "/_next/static/x.js", "/logo.png", "/icon.svg", "/opengraph-image"]) {
    assert.equal(runs(www, p), false, p);
  }
  for (const prefix of PUBLIC_MARKETING_PREFIXES) {
    assert.equal(runs(www, prefix), false, prefix);
    assert.equal(runs(www, `${prefix}/anything`), false, `${prefix}/anything`);
  }
});

test("on www the proxy still guards sign-in, protected areas and probes", () => {
  const www = "www.logicintelligencetechnologies.in";
  for (const p of ["/login", "/reset-password", "/checklist.pdf", "/.env", "/wp-admin/x", "/ADMIN", "/aboutx", "/console/billing/add-funds", "/logic/new"]) {
    assert.equal(runs(www, p), true, p);
  }
  for (const prefix of PROTECTED_PREFIXES) {
    assert.equal(runs(www, prefix), true, prefix);
    assert.equal(runs(www, `${prefix}/x`), true, `${prefix}/x`);
  }
  // Preview and deployment URLs behave like www.
  assert.equal(runs("logicintelligencetechnologies-abc-vikashsaravanan.vercel.app", "/about"), false);
  assert.equal(runs("logicintelligencetechnologies-abc-vikashsaravanan.vercel.app", "/admin"), true);
});
