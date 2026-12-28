require.cache[require.resolve("server-only")] = { id: "server-only", filename: "server-only", loaded: true, exports: {} } as unknown as NodeJS.Module;
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { calculateEngagementFinancials } from "../../src/lib/engagements/financials";
import { releasedProposal, signedAgreement, sowChapters } from "../../src/lib/engagements/project-record";
import { priceLines } from "../../src/lib/engagements/proposal-document";
import type { ClientEngagement } from "../../src/lib/engagements/types";
import { onboardingSchema, requirementsSchema } from "../../src/lib/projects/answers";

/* eslint-disable @typescript-eslint/no-require-imports */
const { generateSowPdf } = require("../../src/lib/pdf/proposal-pdf") as typeof import("../../src/lib/pdf/proposal-pdf");
const { loadPdfParse } = require("../../src/lib/logic/pdf-runtime") as typeof import("../../src/lib/logic/pdf-runtime");
/* eslint-enable @typescript-eslint/no-require-imports */

const proposalData = {
  proposalRef: "LIT-PROP-TEST-01",
  validUntil: "31 January 2027",
  released_at: "2026-12-20T10:00:00Z",
  executiveSummary: "A booking website for a small hotel.",
  challenges: ["Guests book by phone only."],
  deliverables: [{ id: "D-01", title: "Booking website", description: "Rooms, prices and online booking.", format: "Live website", acceptance: "A guest can book a room" }, { id: "D-02", title: "", description: "empty line" }],
  phases: [{ phase: "Phase 1", title: "Design", desc: "Pages and texts", gate: "" }],
};
const engagement = {
  id: "e1", engagement_ref: "ENG-2026-ABCDE", company_name: "Hill View Stay", contact_name: "Test Person", contact_email: "person@example.com",
  project_title: "Booking website", current_stage: "proposal", status: "active", metadata: { proposal_data: proposalData, proposal_released: true, contract_subtotal: 40000 },
} as unknown as ClientEngagement;

const text = async (pdf: Buffer) => {
  const { PDFParse } = await loadPdfParse();
  const parser = new PDFParse({ data: new Uint8Array(pdf) });
  return (await parser.getText()).text.replace(/\s+/g, " ");
};

describe("project records", () => {
  it("keeps only the fields of the form: a client can never send a price, a status or a proof", () => {
    const sent = { kind: "website", what: "A website for my shop.", subtotal: 1, status: "verified", paid: true, amount: 1, proposalRef: "x", signedAgreement: {}, quotation: {} };
    assert.deepEqual(Object.keys(requirementsSchema.parse(sent)).sort(), ["enough", "examples", "files", "have", "kind", "languages", "notes", "points", "services", "timeline", "website", "what"]);
    const on = onboardingSchema.parse({ contact: { name: "Asha", phone: "", email: "a@example.com" }, texts: "now", access: {}, plan: [{ title: "mine" }], status: "approved" });
    assert.ok(!("plan" in on) && !("status" in on));
  });
  it("refuses a password in every text field", () => {
    for (const field of ["what", "notes", "languages", "timeline"]) assert.equal(requirementsSchema.safeParse({ kind: "website", what: "A website for my shop.", [field]: "my password: hunter22x" }).success, false, field);
    const base = { contact: { name: "Asha", phone: "", email: "a@example.com" }, texts: "now" };
    for (const bad of [{ ...base, access: { note: "password is hunter22" } }, { ...base, material: "pin: 445566", access: {} }, { ...base, access: { helper: { name: "Ravi", contact: "token=abcd1234efgh" } } }]) assert.equal(onboardingSchema.safeParse(bad).success, false);
  });

  it("shows a proposal only after it is released, without empty lines", () => {
    assert.equal(releasedProposal({ metadata: { proposal_data: proposalData } }), null);
    const proposal = releasedProposal(engagement)!;
    assert.equal(proposal.deliverables.length, 1);
  });

  it("builds the agreement from the project and the price, without GST and without another project's facts", () => {
    const body = sowChapters(engagement, releasedProposal(engagement)!, calculateEngagementFinancials(40000)).map((c) => c.body).join("\n");
    for (const part of ["Hill View Stay", "Booking website", "₹40,000.00", "₹20,000.00", "no GST is charged", "30 days"]) assert.ok(body.includes(part), part);
    assert.doesNotMatch(body, /HIPAA|Next\.js 15|LIT-PROP-2026-084|\(18%/);
  });

  it("shows no signed agreement before the signature", () => assert.equal(signedAgreement({}), null));

  it("makes the agreement as PDF", async () => {
    const price = calculateEngagementFinancials(40000, { discountAmount: 5000 });
    const chapters = sowChapters(engagement, releasedProposal(engagement)!, price);
    const s = await text(await generateSowPdf({ reference: "LIT-AGR-2026-ABCDE", projectTitle: "Booking website", client: { company: "Hill View Stay", contact: "Test Person", email: "person@example.com" }, chapters, total: price.totalFormatted, signed: null }));
    for (const part of ["SERVICE AGREEMENT", "LIT-AGR-2026-ABCDE", "Not signed yet", "₹35,000.00", "₹17,500.00"]) assert.ok(s.includes(part), part);
    assert.equal(priceLines(calculateEngagementFinancials(0)), null);
  });

  it("the client portal contains no invented project facts", () => {
    const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => { const full = path.join(dir, f); return statSync(full).isDirectory() ? files(full) : /\.tsx?$/.test(f) ? [full] : []; });
    for (const file of [...files("src/app/client"), ...files("src/app/admin/projects")]) {
      assert.doesNotMatch(readFileSync(file, "utf8"), /142 \/ 142|98 \/ 100|d89a999|LIT-PROP-2026-084|LIT-CR-2026-001|@logicintelligence\b|HIPAA|VERIFIED PASS|ENG-2026-LIT-SAMPLE|2026-10-22/, file);
    }
  });
});
