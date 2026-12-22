import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { decideLanguage, detectLanguage, parseLanguageChoice } from "../../src/lib/omnichannel/language";
import { PATH_ALIASES, PUBLIC_PAGES, canonicalPath, fixSiteLinks } from "../../src/config/site-links";
import { agreementCheckReply, extractAgreementCodes } from "../../src/lib/omnichannel/media-pure";

// ---------------------------------------------------------------- language

test("detects English, Tamil script and Tanglish", () => {
  assert.equal(detectLanguage("What is the price of a website for my clinic?"), "english");
  assert.equal(detectLanguage("வணக்கம், எனக்கு ஒரு வெப்சைட் வேண்டும்"), "tamil");
  assert.equal(detectLanguage("website venum, evlo aagum nu sollunga"), "tanglish");
  assert.equal(detectLanguage("enna price?"), "tanglish");
});

test("mirrors the message when the language does not change", () => {
  const d = decideLanguage({ current: "Unga office enga iruku?", previousInbound: ["website venum sollunga"], preference: null, askedBefore: false });
  assert.deepEqual(d, { kind: "reply-in", language: "tanglish" });
});

test("asks once when the person switches language", () => {
  const d = decideLanguage({ current: "What is your address?", previousInbound: ["வணக்கம் எனக்கு உதவி வேண்டும்"], preference: null, askedBefore: false });
  assert.deepEqual(d, { kind: "ask" });
  const again = decideLanguage({ current: "What is your address?", previousInbound: ["வணக்கம் எனக்கு உதவி வேண்டும்"], preference: null, askedBefore: true });
  assert.equal(again.kind, "reply-in", "never asks twice");
});

test("an answer to the question is saved and then always followed", () => {
  assert.deepEqual(decideLanguage({ current: "2", previousInbound: [], preference: null, askedBefore: true, justAsked: true }), { kind: "saved", language: "tamil" });
  assert.deepEqual(decideLanguage({ current: "Tell me your price list", previousInbound: [], preference: "tamil", askedBefore: true }), { kind: "reply-in", language: "tamil" });
  assert.deepEqual(decideLanguage({ current: "2", previousInbound: [], preference: "tamil", askedBefore: true }), { kind: "reply-in", language: "tamil" }, "a bare number later is not a language change");
  assert.equal(parseLanguageChoice("Tanglish"), "tanglish");
  assert.equal(parseLanguageChoice("I want a website"), null);
});

// ---------------------------------------------------------------- links

test("/career becomes /jobs and invented paths go home", () => {
  assert.equal(fixSiteLinks("Apply at logicintelligencetechnologies.in/career."), "Apply at https://www.logicintelligencetechnologies.in/jobs.");
  assert.equal(fixSiteLinks("See https://www.logicintelligencetechnologies.in/careers/frontend-intern"), "See https://www.logicintelligencetechnologies.in/jobs");
  assert.equal(fixSiteLinks("https://www.logicintelligencetechnologies.in/ai-chatbot-pricing"), "https://www.logicintelligencetechnologies.in");
  assert.equal(fixSiteLinks("https://www.logicintelligencetechnologies.in/services/web-development"), "https://www.logicintelligencetechnologies.in/services/web-development");
  assert.equal(fixSiteLinks("Mail hello@logicintelligencetechnologies.in today"), "Mail hello@logicintelligencetechnologies.in today", "emails are untouched");
  assert.equal(fixSiteLinks("https://docs.logicintelligencetechnologies.in/api"), "https://docs.logicintelligencetechnologies.in/api");
  assert.equal(fixSiteLinks("https://shop.logicintelligencetechnologies.in/x"), "https://www.logicintelligencetechnologies.in/x".replace("/x", ""));
  assert.equal(canonicalPath("/Contact-Us/"), "/contact");
});

test("every listed page and alias target really exists in src/app", () => {
  const app = join(__dirname, "../../src/app");
  const groups = readdirSync(app).filter((d) => d.startsWith("("));
  const exists = (p: string) =>
    p === "/" ||
    [app, ...groups.map((g) => join(app, g))].some((root) => existsSync(join(root, p.slice(1), "page.tsx")));
  for (const p of PUBLIC_PAGES) assert.ok(exists(p), `missing page for ${p}`);
  for (const target of Object.values(PATH_ALIASES)) assert.ok(exists(target), `alias target ${target} missing`);
  assert.ok(!exists("/career"), "/career must stay an alias, not a page");
});

// ---------------------------------------------------------------- agreements

test("finds SHA-256 codes and never calls an unknown code genuine", () => {
  const code = "a".repeat(64);
  assert.deepEqual(extractAgreementCodes(`Code: ${code.toUpperCase()} ok`), [code]);
  assert.deepEqual(extractAgreementCodes("b".repeat(65)), [], "65 characters is not a code");
  const bad = agreementCheckReply([{ code, document: null }]);
  assert.match(bad, /Not verified/);
  assert.doesNotMatch(bad, /Genuine/);
  const good = agreementCheckReply([{ code, document: { documentType: "Signed agreement", reference: "LIT/AG/1", title: "MoU", issuedAt: "2026-12-01T05:00:00Z", signatory: "V****h S.", organisation: "CSC" } }]);
  assert.match(good, /Genuine/);
  assert.match(good, /LIT\/AG\/1/);
});
