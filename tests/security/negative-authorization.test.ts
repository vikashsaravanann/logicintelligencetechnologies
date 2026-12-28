/* eslint-disable @typescript-eslint/no-require-imports */
// Stub server-only for standalone Node.js test runner
require.cache[require.resolve("server-only")] = {
  id: require.resolve("server-only"),
  filename: require.resolve("server-only"),
  loaded: true,
  exports: {},
} as unknown as NodeJS.Module;

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { hasCapability, CAPABILITIES, SUPER_ADMIN_ONLY_CAPABILITIES } from "../../src/config/roles.ts";

const { verifyStaffClientAssignment } = require("../../src/lib/support/staff-support.ts");

const source = (path: string) => fs.readFileSync(path, "utf8");

test("S01 Negative Authorization: Client API routes strip and reject spoofed x-client-email headers", () => {
  const clientRoutes = [
    "src/app/api/client/actions/route.ts",
    "src/app/api/client/decisions/route.ts",
    "src/app/api/client/messages/route.ts",
    "src/app/api/client/notification-preferences/route.ts",
    "src/app/api/client/notifications/route.ts",
    "src/app/api/client/search/route.ts",
  ];

  for (const route of clientRoutes) {
    const code = source(route);
    assert.ok(
      !code.includes('req.headers.get("x-client-email")'),
      `${route} must not trust unverified x-client-email header`
    );
    assert.ok(
      code.includes("getVerifiedClientUser"),
      `${route} must enforce getVerifiedClientUser session authentication`
    );
  }
});

test("S02 & S04 Negative Authorization: payment requests are only readable by their secure token", () => {
  const dbCode = source("src/lib/payments/db.ts");
  assert.ok(dbCode.includes("export async function getPaymentRequestByToken"), "payment requests are looked up by secure token");
  assert.ok(!dbCode.includes("export async function recordPaymentAttempt"), "client-reported UTR submissions are removed");
  const webhook = source("src/app/api/webhooks/cashfree/route.ts");
  assert.ok(/verify/i.test(webhook), "Cashfree webhook verifies its signature before settling");
});


test("S05 Negative Authorization: Financial & Invoice PDF endpoints deny unauthorized callers & prevent cache poisoning", () => {
  const financialPdfCode = source("src/app/api/documents/financial/[id]/route.ts");
  assert.ok(
    financialPdfCode.includes("Cache-Control"),
    "Financial document route must set Cache-Control header"
  );
  assert.ok(
    financialPdfCode.includes("private, no-cache, no-store, must-revalidate"),
    "Financial document route must enforce private no-cache headers"
  );
  assert.ok(
    financialPdfCode.includes("createRouteHandlerClient"),
    "Financial document route must authenticate via Supabase session"
  );

  const invoicePdfCode = source("src/app/api/documents/invoice/[invoiceId]/pdf/route.ts");
  assert.ok(
    invoicePdfCode.includes("private, no-cache, no-store, must-revalidate"),
    "Invoice PDF route must enforce private no-cache headers"
  );
  assert.ok(
    invoicePdfCode.includes("createRouteHandlerClient"),
    "Invoice PDF route must authenticate via Supabase session"
  );
});

test("S06 Negative Authorization: Quotation PDF denies unauthenticated UUID lookups and draft downloads", () => {
  const quotationPdfCode = source("src/app/api/documents/quotation/[token]/pdf/route.ts");
  assert.ok(
    quotationPdfCode.includes('process.env.NODE_ENV !== "production"'),
    "Quotation PDF sample bypass must be locked to non-production only"
  );
  assert.ok(
    quotationPdfCode.includes("isStaff"),
    "Quotation PDF route must verify staff authentication for internal UUID lookups"
  );
  assert.match(quotationPdfCode, /!isStaff && !isClientVisible\(quotation\.status\)/, "Quotation PDF route must reject draft quotations for public clients");
  assert.ok(
    quotationPdfCode.includes("private, no-cache, no-store, must-revalidate"),
    "Quotation PDF route must enforce private no-cache headers"
  );
});

test("S07 & B04 Negative Authorization: Staff support assignment denies split-identifier bypass", async () => {
  // Negative test: verifyStaffClientAssignment should return allowed: false if client and engagement do not match together
  const assignmentCheck = await verifyStaffClientAssignment({
    staffUserId: "staff-1",
    staffRole: "support",
    clientId: "cl-unassigned-client-id",
    engagementId: "eng-some-unassigned-id",
  });
  assert.equal(assignmentCheck.allowed, false, "Must return allowed: false for unassigned client & engagement");
});

test("S08 Negative Authorization: Suspended and offboarded staff sessions resolve to null", () => {
  const sessionCode = source("src/lib/auth/session.ts");
  assert.ok(
    sessionCode.includes('ws && ["suspended", "revoked", "archived"].includes(ws.status)'),
    "resolveStaff must reject staff when workspace status is not active"
  );
  assert.ok(
    sessionCode.includes('emp && ["suspended", "offboarded"].includes(emp.employment_status)'),
    "resolveStaff must reject staff when employment status is not active"
  );
});

test("B08 Negative Authorization: Viewer role cannot hold any write, manage, or approve capabilities", () => {
  const forbiddenKeywords = ["write", "manage", "approve", "issue", "send", "upload", "review"];
  for (const c of CAPABILITIES) {
    if (forbiddenKeywords.some((k) => c.endsWith(`.${k}`))) {
      assert.equal(
        hasCapability("viewer", c),
        false,
        `Viewer must not hold forbidden capability: ${c}`
      );
    }
  }
});

test("B08 Negative Authorization: Operations & Developer roles cannot hold Super Admin commercial capabilities", () => {
  for (const c of SUPER_ADMIN_ONLY_CAPABILITIES) {
    assert.equal(
      hasCapability("operations", c),
      false,
      `Operations must not hold super admin only capability: ${c}`
    );
    assert.equal(
      hasCapability("developer", c),
      false,
      `Developer must not hold super admin only capability: ${c}`
    );
  }
});

test("U06 Negative Authorization: a quotation is accepted by one database function that checks everything", () => {
  const action = source("src/lib/quotations/actions.ts");
  const accept = action.slice(action.indexOf("export async function acceptQuotationClientAction"), action.indexOf("export async function requestQuotationRevisionClientAction"));
  // All four points, name and email are checked on the server; the address and browser come from the request, not from the client.
  for (const point of ["exact_version", "scope_and_pricing", "two_milestones", "authority_declaration"]) assert.match(accept, new RegExp(`!consent\\??\\.${point}`));
  assert.match(accept, /clientName\?\.trim\(\)/);
  assert.match(accept, /clientEmail\?\.trim\(\)/);
  assert.match(accept, /h\.get\('x-forwarded-for'\)/);
  assert.doesNotMatch(accept, /clientDetails\.(ipAddress|userAgent)/);
  // The page of the quotation and the step of the project share one way, and it ends in the database function.
  const shared = source("src/lib/quotations/client.ts"), way = shared.slice(shared.indexOf("export async function acceptAsClient"), shared.indexOf("export async function askChangeAsClient"));
  assert.match(accept, /await acceptAsClient\(quotation,/);
  assert.match(source("src/lib/projects/client-actions.ts"), /await acceptAsClient\(q, \{ name: a\.data\.name, email: viewer\.email,[^}]*totalPaise: a\.data\.totalPaise/, "in a project the address comes from the session");
  assert.match(way, /await acceptQuotation\(\{[\s\S]*expectedTotalPaise: Math\.round\(who\.totalPaise\)/);
  assert.match(way, /if \(!result\.success\) return \{ ok: false/);
  assert.doesNotMatch(way, /\.from\(|status: 'accepted'/, "no second way that could mark it as accepted");
  const db = source("src/lib/quotations/db.ts");
  const save = db.slice(db.indexOf("export async function acceptQuotation("), db.indexOf("// ── 7. Audit"));
  assert.match(save, /rpc\("accept_quotation_v6"/);
  assert.match(save, /p_expected_total_paise: input\.expectedTotalPaise/);
  assert.match(save, /if \(error \|\| !data\)[\s\S]*success: false/);
  assert.doesNotMatch(save, /\.from\(/, "no second way that could report success without a record");
  // Drafts, withdrawn and old quotations are refused by the database function itself.
  const sql = fs.readdirSync("supabase/migrations").filter((f) => f.endsWith(".sql")).sort().map((f) => source(`supabase/migrations/${f}`)).filter((t) => /CREATE OR REPLACE FUNCTION public\.accept_quotation_v6/i.test(t)).at(-1) ?? "";
  for (const code of ["INVALID_STATUS", "QUOTATION_EXPIRED", "PRICE_MISMATCH"]) assert.ok(sql.includes(code), code);
});

test("U07 Negative Authorization: every quotation route and coupon action needs a founder capability", () => {
  const files = ["route.ts", "[id]/publish/route.ts", "[id]/duplicate/route.ts", "[id]/send-email/route.ts"].map((f) => source(`src/app/api/admin/quotations/${f}`));
  for (const text of files) {
    const cap = /requireCapabilityApi\(req, "([^"]+)"\)/.exec(text)?.[1] ?? "";
    assert.ok((SUPER_ADMIN_ONLY_CAPABILITIES as readonly string[]).includes(cap), cap || "no capability");
  }
  const action = source("src/lib/quotations/actions.ts");
  assert.match(action, /createCouponAction[\s\S]*?requireCapabilityAction\('coupon\.manage'/);
  assert.match(action, /toggleCouponStatusAction[\s\S]*?requireCapabilityAction\('coupon\.activate'/);
  assert.doesNotMatch(action, /getStaffSession/);
});
