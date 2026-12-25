require.cache[require.resolve("server-only")] = { id: "server-only", filename: "server-only", loaded: true, exports: {} } as unknown as NodeJS.Module;
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

/* eslint-disable @typescript-eslint/no-require-imports */
const { agreementFile } = require("../../src/lib/agreements/agreement-file") as typeof import("../../src/lib/agreements/agreement-file");
const { generateQuotationPdf } = require("../../src/lib/pdf/quotation-pdf-generator") as typeof import("../../src/lib/pdf/quotation-pdf-generator");
const { generatePdfBytes } = require("../../src/lib/logic/document-export") as typeof import("../../src/lib/logic/document-export");
const { loadPdfParse } = require("../../src/lib/logic/pdf-runtime") as typeof import("../../src/lib/logic/pdf-runtime");
const catalog = require("../../src/lib/agreements/extended-catalog") as Record<string, unknown>;
/* eslint-enable @typescript-eslint/no-require-imports */

async function textOf(bytes: Uint8Array): Promise<string> {
  const { PDFParse } = await loadPdfParse();
  const parser = new PDFParse({ data: new Uint8Array(bytes) });
  return (await parser.getText()).text.replace(/\s+/g, " ");
}
const record = {
  id: "1", secure_token: "t", reference_code: "LIT-AGR-TEST", agreement_type: "mutual-nda", agreement_category: "", title: "MUTUAL NDA", recipient_name: "Asha Kumar", recipient_email: "asha@example.com",
  recipient_org: "Kumar Mills", recipient_role: "Director", effective_date: "2026-12-25", compensation_or_fee: "None", custom_terms: "", status: "sent", created_at: "2026-12-25T04:00:00Z",
} as unknown as Parameters<typeof agreementFile>[0];

describe("agreement PDF", () => {
  it("prints both parties and every clause of the signing page, before signing without a certificate", async () => {
    const { filename, content } = await agreementFile(record);
    assert.equal(filename, "LIT-AGR-TEST.pdf");
    const text = await textOf(content);
    for (const part of ["MUTUAL NDA", "Kumar Mills", "Asha Kumar", "Vikash Saravanan", "Not signed yet", "25 December 2026"]) assert.ok(text.includes(part), part);
    assert.ok(!text.replace(/ /g, "").includes("CERTIFICATEOFELECTRONICSIGNATURE"));
  });
  it("prints exactly the signed text with its seal after signing", async () => {
    const hash = "b".repeat(64);
    const { content } = await agreementFile({
      ...record, status: "signed", signed_name: "Asha Kumar", signed_role: "Director", signed_org: "Kumar Mills", signed_at_utc: "2026-12-25T05:00:00Z", sha256_hash: hash,
      signed_clauses: [{ id: "a", number: "1", title: "The signed clause", body: "Only this text was signed." }],
    });
    const text = await textOf(content);
    for (const part of ["THESIGNEDCLAUSE"]) assert.ok(text.replace(/ /g, "").includes(part), part);
    for (const part of ["Only this text was signed.", hash, "10:30:00 am IST"]) assert.ok(text.includes(part), part);
  });
  it("can be made for every agreement type", async () => {
    const types = new Set(Object.values(catalog).flatMap((v) => (v && typeof v === "object" ? Object.values(v) : [])).filter((d): d is { type: string; title: string } => Boolean((d as { roleSpecificClauses?: unknown })?.roleSpecificClauses)).map((d) => d.type));
    assert.ok(types.size >= 40);
    for (const type of types) {
      const { content } = await agreementFile({ ...record, agreement_type: type });
      assert.equal(content.subarray(0, 5).toString(), "%PDF-", type);
    }
  });
});

describe("quotation and chat PDFs", () => {
  it("prints the terms of this quotation, the real sums and no GST claim", async () => {
    const { bytes, sha256 } = await generateQuotationPdf({
      quotationRef: "LIT-QT-1", versionNumber: 2, dateIssued: "December 25, 2026", validUntil: "January 24, 2027", projectTitle: "Shop", client: { companyName: "Kumar Mills", contactName: "Asha", contactEmail: "asha@example.com" },
      items: [{ itemNumber: 1, serviceCode: "FE-01", categoryName: "", title: "Website", scopeSummary: "Five pages", unit: "project", quantity: 1, unitPricePaise: 5_000_000, extendedAmountPaise: 5_000_000 }],
      subtotalPaise: 5_000_000, discountPaise: 0, taxPaise: 0, totalPayablePaise: 5_000_000, milestone1Paise: 2_500_000, milestone2Paise: 2_500_000, terms: ["A term only this customer has."],
    });
    assert.match(sha256, /^[a-f0-9]{64}$/);
    const text = await textOf(bytes);
    for (const part of ["₹50,000.00", "₹25,000.00", "Rupees Fifty Thousand Only", "A term only this customer has.", "not registered for GST"]) assert.ok(text.includes(part), part);
    assert.ok(!text.includes("GST invoice"));
  });
  it("prints a price list with the rupee sign, and asks for Word only for scripts it cannot print", async () => {
    const prices = await generatePdfBytes("## Price\n\nThe price is **₹8,999** only.\n\n| Service | Price |\n|---|---|\n| Starter Website | ₹8,999 |", "Price");
    assert.equal(prices.indicNotice, false);
    assert.ok((await textOf(prices.bytes)).includes("₹8,999"));
    assert.equal((await generatePdfBytes("नमस्ते")).indicNotice, true);
  });
  it("invoices and receipts no longer print the Udyam number", () => {
    const source = readFileSync("src/lib/pdf/invoice-receipt-generator.ts", "utf8");
    assert.ok(!/msmeUdyamNumber[^:]/.test(source.replace(/msmeUdyamNumber: .*/, "")));
    assert.ok(!source.includes("MSME Registration"));
  });
});
