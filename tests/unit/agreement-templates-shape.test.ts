import { test } from "node:test";
import assert from "node:assert/strict";
import { ALL_AGREEMENTS, getExtendedAgreement } from "../../src/lib/agreements/extended-catalog";

// Every template used to get the same 12 generic sections, so a POSH
// acknowledgement had "Commercial Terms" and an IP assignment that contradicted
// its own "no IP obligations" line. Each document now gets only the sections
// that fit its shape, numbered in order.

const ctx = {
  referenceCode: "DIG-TEST-1",
  recipientName: "Asha Kumar",
  recipientEmail: "asha@example.com",
  recipientOrg: "Acme",
  recipientRole: "Director",
  effectiveDate: "2026-12-21",
  compensationOrFee: "",
  customTerms: "",
};

const titles = (type: string) => getExtendedAgreement(type)!.roleSpecificClauses(ctx).map((c) => c.title);

test("policy and consent documents carry no commercial, deliverable or IP-assignment sections", () => {
  for (const type of ["posh-acknowledgement", "code-of-conduct-coi", "acceptable-use-security", "remote-work-device-policy", "background-check-consent", "dpdp-hr-undertaking"]) {
    const t = titles(type).join(" | ");
    assert.doesNotMatch(t, /Commercial Terms|Deliverables, Quality|Intellectual Property Assignment/, type);
  }
  assert.match(titles("background-check-consent").join(" | "), /Data Protection/);
});

test("contracts keep the full set of sections", () => {
  const t = titles("sow-service-agreement").join(" | ");
  for (const s of ["Commercial Terms", "Intellectual Property", "Confidentiality", "Term, Notice", "Governing Law"]) assert.match(t, new RegExp(s));
});

test("sections are numbered 01, 02, ... in order and the closing clause states the real count", () => {
  for (const def of ALL_AGREEMENTS) {
    const cl = def.roleSpecificClauses(ctx);
    if (def.type === "csc-technology-partner") continue;
    cl.forEach((c, i) => assert.equal(c.number, String(i + 1).padStart(2, "0"), `${def.code} #${i + 1}`));
    assert.equal(new Set(cl.map((c) => c.id)).size, cl.length, `${def.code} ids unique`);
    assert.doesNotMatch(cl[cl.length - 1].body, /all twelve sections/, def.code);
  }
});

test("an empty fee never leaves a dangling ': .'", () => {
  for (const def of ALL_AGREEMENTS) {
    const text = JSON.stringify(def.roleSpecificClauses(ctx));
    assert.doesNotMatch(text, /:\s*\.\s*"|schedule: \./i, def.code);
  }
});

test("the licence and API credit agreements exist, and every type and code is unique", () => {
  assert.ok(getExtendedAgreement("software-licence-subscription"));
  assert.ok(getExtendedAgreement("api-credits-terms"));
  assert.equal(new Set(ALL_AGREEMENTS.map((d) => d.type)).size, ALL_AGREEMENTS.length);
  assert.equal(new Set(ALL_AGREEMENTS.map((d) => d.code)).size, ALL_AGREEMENTS.length);
});
