require.cache[require.resolve("server-only")] = { id: "server-only", filename: "server-only", loaded: true, exports: {} } as unknown as NodeJS.Module;
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { calculateEngagementFinancials } from "../../src/lib/engagements/financials";
import { clientSafePayload, draftForStage, publishedStageSchema, readPublished, releasedProposal, signedAgreement, sowChapters } from "../../src/lib/engagements/project-record";
import { priceLines, proposalInput } from "../../src/lib/engagements/proposal-document";
import type { ClientEngagement } from "../../src/lib/engagements/types";

/* eslint-disable @typescript-eslint/no-require-imports */
const db = require("../../src/lib/engagements/db") as typeof import("../../src/lib/engagements/db");
const { generateProposalPdf, generateSowPdf } = require("../../src/lib/pdf/proposal-pdf") as typeof import("../../src/lib/pdf/proposal-pdf");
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
  it("removes prices, statuses and proofs from what a client sends", () => {
    const safe = clientSafePayload({ notes: "Hello", subtotal: 1, status: "verified", bank_verified: true, published: {}, amount: 1, proposalRef: "x", signedAgreement: {}, tickets: [] });
    assert.deepEqual(safe, { notes: "Hello" });
    assert.deepEqual(clientSafePayload(null), {});
  });

  it("a client action cannot store a price", async () => {
    const result = await db.submitStageAction({ engagementRef: "ENG-2026-LIT-SAMPLE", stageKey: "checklist", action: "submit_checklist", payload: { subtotal: 1, status: "approved", selectedItems: [1, 2] }, actorRole: "client" });
    assert.ok(result.success);
    assert.equal(result.stage?.snapshot.subtotal, undefined);
    assert.equal(result.status, "under_review");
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

  it("reads published content only when it is complete", () => {
    const content = { summary: "Plan", link: "https://example.com", rows: [{ title: "A", details: "", status: "Agreed", reference: "" }] };
    assert.equal(readPublished({ published: { ...content, publishedAt: "2026-12-25T00:00:00Z" } })?.rows.length, 1);
    assert.equal(readPublished({}), null);
    assert.equal(publishedStageSchema.safeParse({ ...content, link: "javascript:alert(1)" }).success, false);
    assert.equal(publishedStageSchema.safeParse({ ...content, rows: [] }).success, false);
    assert.equal(draftForStage("delivery-acceptance", releasedProposal(engagement)).rows[0].status, "Not delivered");
    assert.equal(signedAgreement({}), null);
  });

  it("makes the proposal and the statement of work as PDF", async () => {
    const proposal = releasedProposal(engagement)!;
    const price = calculateEngagementFinancials(40000, { discountAmount: 5000 });
    const p = await text(await generateProposalPdf(proposalInput(engagement, proposal, price)));
    for (const part of ["PROJECT PROPOSAL", "LIT-PROP-TEST-01", "Booking website", "₹35,000.00", "₹17,500.00", "Discount"]) assert.ok(p.includes(part), part);
    const chapters = sowChapters(engagement, proposal, price);
    const s = await text(await generateSowPdf({ reference: "LIT-SOW-2026-ABCDE", projectTitle: "Booking website", client: { company: "Hill View Stay", contact: "Test Person", email: "person@example.com" }, chapters, total: price.totalFormatted, signed: null }));
    assert.ok(s.includes("STATEMENT OF WORK") && s.includes("Not signed yet"));
    assert.equal(priceLines(calculateEngagementFinancials(0)), null);
  });

  it("the client portal contains no invented project facts", () => {
    const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => { const full = path.join(dir, f); return statSync(full).isDirectory() ? files(full) : /\.tsx?$/.test(f) ? [full] : []; });
    for (const file of [...files("src/app/engagement"), "src/app/admin/engagements/[id]/EngagementDetailAdminClient.tsx", "src/app/admin/engagements/components/ProposalBuilderModal.tsx"]) {
      assert.doesNotMatch(readFileSync(file, "utf8"), /142 \/ 142|98 \/ 100|d89a999|LIT-PROP-2026-084|LIT-CR-2026-001|@logicintelligence\b|HIPAA|VERIFIED PASS|ENG-2026-LIT-SAMPLE|2026-10-22/, file);
    }
  });
});
