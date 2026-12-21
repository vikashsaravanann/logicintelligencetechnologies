import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { OPEN_ROLES } from "../../src/data/jobsRolesData";
import { STAFF_ROLE_PRESETS } from "../../src/config/staff-role-presets";
import { buildStaffNavigation, STAFF_MODULE_NAV } from "../../src/config/staff-nav";

// Every job on /jobs needs a workspace preset, and every module a preset grants
// must open a real staff page. The Chief AI Officer had no preset, "automations"
// and "SEO" were granted with no page behind them, and Leads/Activity were
// placeholders.

test("every job opening has a workspace preset and no preset is orphaned", () => {
  const ids = OPEN_ROLES.map((r) => r.id);
  assert.deepEqual(ids.filter((id) => !STAFF_ROLE_PRESETS[id]), []);
  assert.deepEqual(Object.keys(STAFF_ROLE_PRESETS).filter((k) => !ids.includes(k)), []);
});

test("every module a preset grants has a page in the staff menu", () => {
  const navCaps = new Set(["documents.read", ...STAFF_MODULE_NAV.map((e) => e.capability)]);
  for (const [role, p] of Object.entries(STAFF_ROLE_PRESETS)) {
    for (const m of p.modules) assert.ok(navCaps.has(m), `${role}: ${m} has no staff page`);
  }
});

test("SEO and Agreements appear for the people allowed to use them", () => {
  const hrefs = (caps: string[]) => buildStaffNavigation(caps).map((e) => e.href);
  assert.ok(hrefs(["seo.read"]).includes("/staff/seo"));
  assert.ok(!hrefs([]).includes("/staff/seo"));
  assert.ok(hrefs(["agreements.staff"]).includes("/staff/agreements"));
  assert.ok(!hrefs([]).includes("/staff/agreements"));
});

test("Leads, Activity and SEO are real pages, not placeholders", () => {
  for (const p of ["leads", "activity", "seo"]) {
    const src = readFileSync(new URL(`../../src/app/staff/${p}/page.tsx`, import.meta.url), "utf8");
    assert.doesNotMatch(src, /will appear here|appear here when available/i, p);
    assert.match(src, /requireStaff(Capability|Portal)\(/, p);
  }
  const leads = readFileSync(new URL("../../src/app/staff/leads/page.tsx", import.meta.url), "utf8");
  assert.match(leads, /v_staff_safe_leads/, "staff read leads through the masked view");
});
