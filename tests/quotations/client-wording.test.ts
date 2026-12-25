import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readFileSync } from "node:fs";
import { CANONICAL_SERVICES_CATALOG } from "@/lib/quotations/catalog-seed-data";
import { STANDARD_QUOTATION_TERMS, TIMELINE_NOT_SET } from "@/lib/quotations/pricing";

describe("what a client reads on a quotation", () => {
  it("the terms name no number of days, because every quotation has its own valid-until date", () => {
    assert.ok(STANDARD_QUOTATION_TERMS.length >= 5);
    for (const term of STANDARD_QUOTATION_TERMS) assert.doesNotMatch(term, /\d+\s*(calendar\s*)?days/i);
  });

  it("the page and the PDF use the same terms", () => {
    const pdf = readFileSync("src/lib/pdf/quotation-pdf-generator.ts", "utf8");
    assert.match(pdf, /STANDARD_QUOTATION_TERMS/);
    assert.doesNotMatch(pdf, /const DEFAULT_TERMS/);
  });

  it("no service text contains a remark that was written for the company", () => {
    for (const service of CANONICAL_SERVICES_CATALOG) {
      assert.doesNotMatch(service.scope_description, /does not imply|never (promise|disclose)|default quoted|starting value|unless priced|unless included|₹|implied/i, service.service_code);
    }
  });

  it("a timeline that nobody entered is not invented", () => {
    assert.equal(TIMELINE_NOT_SET, "To be agreed");
    for (const file of ["src/lib/quotations/db.ts", "src/lib/omnichannel/deal-flow.ts"]) {
      assert.doesNotMatch(readFileSync(file, "utf8"), /"\d+ to \d+ weeks"/, file);
    }
  });
});
