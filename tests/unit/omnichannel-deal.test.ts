import { test } from "node:test";
import assert from "node:assert/strict";
import { DEAL_SERVICE_SLUGS, parseDealAssessment, nextDealStep, projectKindOf, quotationLinesFor, extractQuoteCommand } from "../../src/lib/omnichannel/deal";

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

const small = { ...ready, services: ["seo-optimization"] };

test("a complete website or software opens a project, once, with an email address", () => {
  const a = parseDealAssessment(JSON.stringify(ready))!;
  assert.equal(nextDealStep(a, {}), "open_project");
  assert.equal(nextDealStep(a, { projectId: "e1" }), "none");
  assert.equal(nextDealStep({ ...a, email: null }, {}), "none");
  assert.equal(nextDealStep({ ...a, services: [] }, {}), "none");
  assert.equal(nextDealStep({ ...a, stage: "browsing" }, {}), "none");
  assert.equal(nextDealStep({ ...a, stage: "interested" }, {}), "none");
  assert.equal(projectKindOf(["seo-optimization", "ecommerce-website"]), "shop");
  assert.equal(projectKindOf(["logo-branding"]), null);
});

test("every service of the price list has one clear way", () => {
  const projects = DEAL_SERVICE_SLUGS.filter((s) => projectKindOf([s]));
  assert.equal(projects.length, 15);
  for (const s of ["seo-optimization", "ui-ux-design", "logo-branding", "web-designing", "web-deployment", "cloud-deployment", "api-development", "ai-agents-automation"]) assert.ok(DEAL_SERVICE_SLUGS.includes(s) && !projects.includes(s), s);
});

test("another service: one proposal, and a quotation only after a clear yes", () => {
  const a = parseDealAssessment(JSON.stringify(small))!, yes = { ...a, stage: "wants_quotation" as const };
  assert.equal(nextDealStep(a, {}), "send_proposal");
  assert.equal(nextDealStep(a, { proposalId: "p1" }), "none");
  assert.equal(nextDealStep(yes, {}), "send_proposal");
  assert.equal(nextDealStep(yes, { proposalId: "p1" }), "prepare_quotation");
  assert.equal(nextDealStep(yes, { proposalId: "p1", quotationId: "q1" }), "none");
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
