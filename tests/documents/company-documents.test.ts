import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { PDFDocument } from "pdf-lib";

require.cache[require.resolve("server-only")] = { id: "server-only", filename: "server-only", loaded: true, exports: {} } as unknown as NodeJS.Module;
const { makeCompanyDocument } = require("../../src/lib/company-documents") as typeof import("../../src/lib/company-documents");
const { COMPANY_DOCUMENTS, DOCUMENT_FIELDS, isCompanyDocument } = require("../../src/lib/company-documents/types") as typeof import("../../src/lib/company-documents/types");

const folder = "src/lib/company-documents/";
const code = readdirSync(folder).filter((file) => file.endsWith(".ts")).map((file) => readFileSync(folder + file, "utf8")).join("\n");

describe("the documents about the company", () => {
  it("makes each of them with and without typed details, on the planned number of pages", async () => {
    const pages = { declaration: 2, consent: 2, profile: 23, brand: 19 } as const;
    const long = "A very long value that somebody could type into this field of the form by mistake ".repeat(3);
    for (const kind of Object.keys(COMPANY_DOCUMENTS) as (keyof typeof pages)[]) {
      assert.equal((await PDFDocument.load(await makeCompanyDocument(kind))).getPageCount(), pages[kind], kind);
      const filled = Object.fromEntries(DOCUMENT_FIELDS[kind].map((f) => [f.name, f.type === "choices" ? [...(f.options ?? [])] : f.type === "date" ? "2000-02-29" : long]));
      assert.ok((await PDFDocument.load(await makeCompanyDocument(kind, filled))).getPageCount() <= pages[kind] + 1, `${kind} with long values`);
    }
  });

  it("keeps private details out of the public code", () => {
    assert.doesNotMatch(code, /\b[A-Z]{5}\d{4}[A-Z]\b/, "a PAN");
    assert.doesNotMatch(code, /\b\d{4} ?\d{4} ?\d{4}\b/, "an Aadhaar number");
    assert.doesNotMatch(code, /\bDr\. |\bMrs?\. |born on \d|\b(19|20)\d{2}-\d{2}-\d{2}\b/, "names and dates of private people");
  });

  it("states only what is true", () => {
    const profile = readFileSync(`${folder}profile.ts`, "utf8");
    assert.doesNotMatch(profile, /voice ?shield|free (demo|trial|consultation|service)|github\.com|LIT Smart Hospital|revenue target|\bARR\b|\bCAC\b/i);
    assert.doesNotMatch(code, /Pvt|Logic Intelligence Technologies Private/);
    assert.match(profile, /no ISO 27001 certificate and no SOC 2 report/);
    assert.match(profile, /SERVICE_STARTER_PLANS\.map/, "prices come from the catalogue");
    assert.doesNotMatch(profile, /₹\s?\d/, "no price is written by hand");
  });

  it("describes the brand as the website, the emails and the documents show it", () => {
    const book = readFileSync(`${folder}brand-book.ts`, "utf8");
    assert.doesNotMatch(book, /voice ?shield|github\.com|93428|8,999|18,999|Est\. 2024|Where Logic Meets Innovation/i, "nothing from the old book");
    const css = readFileSync("src/app/styles/tokens.css", "utf8");
    for (const [name, token] of [["Deep Navy", "corp-navy"], ["Ink", "corp-ink"], ["Royal Blue", "corp-blue"], ["Teal", "corp-teal"], ["Bright Turquoise", "corp-cyan"], ["Muted", "text-muted"], ["Slate", "text-secondary"], ["Line", "border-default"]]) {
      const value = new RegExp(`--${token}:\\s*(#[0-9A-Fa-f]{6})`).exec(css)?.[1];
      assert.ok(value && book.includes(`{ name: "${name}", hex: "${value.toUpperCase()}"`), `${name} is ${value} on the website`);
    }
    const { LOOKS } = require("../../emails/components/email-looks") as typeof import("../../emails/components/email-looks");
    for (const look of Object.values(LOOKS)) for (const value of [look.ground, look.strong]) assert.ok(book.includes(value.toUpperCase()), value);
  });

  it("calculates the contrast of two colours correctly", () => {
    const { contrast } = require("../../src/lib/company-documents/brand-book") as typeof import("../../src/lib/company-documents/brand-book");
    assert.equal(contrast("#000000", "#FFFFFF"), 21);
    assert.equal(contrast("#777777", "#FFFFFF").toFixed(2), "4.48");
  });

  it("reserves the declaration and the consent letter for the founder and never logs what was typed", () => {
    const route = readFileSync("src/app/api/admin/company-documents/[kind]/route.ts", "utf8");
    assert.ok(COMPANY_DOCUMENTS.declaration.founderOnly && COMPANY_DOCUMENTS.consent.founderOnly);
    assert.ok(route.indexOf("requireCapabilityApi(") < route.indexOf("makeCompanyDocument(") && route.indexOf("isFounderAccount(auth") < route.indexOf("makeCompanyDocument("));
    assert.match(route, /metadata: \{\}/);
    assert.equal(isCompanyDocument("toString"), false);
  });
});
