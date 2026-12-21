import { test } from "node:test";
import assert from "node:assert/strict";
import { parseDealAssessment, nextDealStep, quotationLinesFor, extractQuoteCommand } from "../../src/lib/omnichannel/deal";

const ready = {
  stage: "ready_for_proposal",
  name: "Priya",
  email: "priya@clinic.in",
  company: "Sunrise Clinic",
  need: "Clinic website with appointment booking",
  services: ["business-website"],
  timeline: "3 weeks",
  scope: ["5 pages", "Appointment form"],
  deliverables: ["Live website"],
};

test("parses the JSON object even when the model wraps it in text", () => {
  const a = parseDealAssessment(`Here you go:\n\`\`\`json\n${JSON.stringify(ready)}\n\`\`\``);
  assert.equal(a?.stage, "ready_for_proposal");
  assert.deepEqual(a?.services, ["business-website"]);
});

test("rejects garbage, bad emails and unknown services", () => {
  assert.equal(parseDealAssessment("no json here"), null);
  const bad = parseDealAssessment(JSON.stringify({ ...ready, email: "not-an-email", services: ["made-up", "business-website"] }));
  assert.equal(bad?.email, null);
  assert.deepEqual(bad?.services, ["business-website"]);
});

test("next step: proposal only once, with an email and a service", () => {
  const a = parseDealAssessment(JSON.stringify(ready))!;
  assert.equal(nextDealStep(a, {}), "send_proposal");
  assert.equal(nextDealStep(a, { proposalId: "p1" }), "none");
  assert.equal(nextDealStep({ ...a, email: null }, {}), "none");
  assert.equal(nextDealStep({ ...a, services: [] }, {}), "none");
  assert.equal(nextDealStep({ ...a, stage: "browsing" }, {}), "none");
});

test("next step: quotation only after a proposal and an explicit yes", () => {
  const a = parseDealAssessment(JSON.stringify({ ...ready, stage: "wants_quotation" }))!;
  assert.equal(nextDealStep(a, {}), "send_proposal");
  assert.equal(nextDealStep(a, { proposalId: "p1" }), "prepare_quotation");
  assert.equal(nextDealStep(a, { proposalId: "p1", quotationId: "q1" }), "none");
  assert.equal(nextDealStep({ ...a, stage: "accepted_proposal" }, { proposalId: "p1" }), "none");
});

test("quotation lines use catalog starting prices plus the Essential Care plan, in paise", () => {
  const lines = quotationLinesFor(["business-website", "seo-optimization", "nope"]);
  assert.equal(lines.length, 4);
  assert.equal(lines[0].quoted_unit_price_paise, 2_500_000);
  assert.equal(lines[1].title, "Business Website — Essential Care maintenance");
  assert.equal(lines[1].unit, "month");
  assert.equal(lines[1].quoted_unit_price_paise, 99_900);
  assert.ok(lines.every((l) => Number.isInteger(l.quoted_unit_price_paise)));
});

test("founder 'send quote' command", () => {
  assert.equal(extractQuoteCommand("send quote LIT-QT-2026-0042"), "LIT-QT-2026-0042");
  assert.equal(extractQuoteCommand("Send Quote"), "latest");
  assert.equal(extractQuoteCommand("what quotes went out today?"), null);
});

test("parses the first complete object even with trailing braces in prose", () => {
  const a = parseDealAssessment(`{"stage":"interested","services":[]} and also {not json}`);
  assert.equal(a?.stage, "interested");
});

test("the email must be one the customer actually typed", async () => {
  const { pinCustomerEmail } = await import("../../src/lib/omnichannel/deal");
  const a = parseDealAssessment(JSON.stringify({ ...ready, email: "priay.sunrise@example.com" }))!;
  const customerLines = ["I run Sunrise Clinic", "Priya, Priya.Sunrise@example.com. send a proposal"];
  assert.equal(pinCustomerEmail(a, customerLines).email, "priya.sunrise@example.com");
  assert.equal(pinCustomerEmail(a, ["no email here"]).email, null);
});

test("at most two services", () => {
  const a = parseDealAssessment(JSON.stringify({ ...ready, services: ["business-website", "seo-optimization", "web-designing"] }));
  assert.deepEqual(a?.services, ["business-website", "seo-optimization"]);
});

test("repairs a missing ] and a cut-off object", () => {
  const a = parseDealAssessment('{"stage":"ready_for_proposal","email":"a@b.co","services":["business-website"],"deliverables":["Website","Admin"} }');
  assert.equal(a?.stage, "ready_for_proposal");
  assert.deepEqual(a?.deliverables, ["Website", "Admin"]);
  const cut = parseDealAssessment('{"stage":"interested","services":["business-website"],"scope":["5 pages","Booking');
  assert.equal(cut?.stage, "interested");
});
