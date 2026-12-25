import { createRequire } from "node:module";
const req = createRequire(process.cwd() + "/package.json");
const so = req.resolve("server-only");
require.cache[so] = { id: so, filename: so, loaded: true, exports: {} } as unknown as NodeJS.Module;
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";

/* eslint-disable @typescript-eslint/no-require-imports */
const { toCsv, csvCell } = require("../../src/lib/admin/exports/csv") as typeof import("../../src/lib/admin/exports/csv");
const reports = require("../../src/lib/admin/exports/reports") as typeof import("../../src/lib/admin/exports/reports");
const { exportPdf } = require("../../src/lib/admin/exports/pdf") as typeof import("../../src/lib/admin/exports/pdf");
const { isFounderAccount } = require("../../src/lib/auth/founder-account") as typeof import("../../src/lib/auth/founder-account");
const { manualInvoiceTotals, manualInvoiceData } = require("../../src/lib/invoices/manual-invoice") as typeof import("../../src/lib/invoices/manual-invoice");
const { readableDate } = require("../../src/lib/agreements/readable-date") as typeof import("../../src/lib/agreements/readable-date");
const { isConfirmLinkType, isTokenHash } = require("../../src/lib/auth/confirm-link") as typeof import("../../src/lib/auth/confirm-link");
const { activeGrants, describeGrants } = require("../../src/lib/workspaces/activation") as typeof import("../../src/lib/workspaces/activation");
const { agreementFile } = require("../../src/lib/agreements/agreement-file") as typeof import("../../src/lib/agreements/agreement-file");
const { ALL_30_AGREEMENTS } = require("../../src/lib/agreements/extended-catalog") as typeof import("../../src/lib/agreements/extended-catalog");
const { loadPdfParse } = require("../../src/lib/logic/pdf-runtime") as typeof import("../../src/lib/logic/pdf-runtime");
/* eslint-enable @typescript-eslint/no-require-imports */
const read = (p: string) => readFileSync(p, "utf8");
async function pages(bytes: Uint8Array): Promise<string[]> {
  const { PDFParse } = await loadPdfParse();
  return (await new PDFParse({ data: new Uint8Array(bytes) }).getText()).pages.map((p: { text: string }) => p.text);
}
const NOW = new Date("2026-12-25T06:00:00Z");
const order = (o: Record<string, unknown>) => ({ purpose: "consultation", item_name: "Call", base_paise: 4900, gst_paise: 0, total_paise: 4900, customer_name: "Asha", customer_email: "asha@example.com", order_reference: "R1", status: "paid", payment_method: "upi", paid_at: "2026-11-30T19:00:00Z", created_at: "2026-11-30T18:00:00Z", client_id: "c1", ...o });

describe("exports", () => {
  it("adds up only paid orders, in paise, and uses the Indian month", () => {
    const r = reports.paymentsReport([order({}), order({ total_paise: 10001, order_reference: "R2", payment_method: null }), order({ status: "failed", total_paise: 999900 })], { consultation: "Consultation" }, NOW);
    assert.deepEqual(r.facts.map((f) => f[1]), ["2", "1", "₹0.00", "₹149.01"]);
    assert.deepEqual(r.summary[1].rows, [["December 2026", "2", "₹149.01"]]);
    assert.ok(r.summary[2].rows.some((row) => row[0] === "Not recorded"));
    assert.equal(r.csv.rows.length, 3);
    assert.equal(r.csv.rows[1][12], 100.01);
  });
  it("keeps unpaid paid-enquiries out and counts job applications apart", () => {
    const lead = (o: Record<string, unknown>) => ({ name: "Asha", email: "a@example.com", source: "contact-form", pipeline_stage: "new_lead", created_at: "2026-12-24T06:00:00Z", ...o });
    const r = reports.enquiriesReport([lead({}), lead({ source: "careers" }), lead({ enquiry_type: "paid_project", payment_status: "created" })], NOW);
    assert.deepEqual(r.facts.map((f) => f[1]), ["1", "1", "2", "2"]);
  });
  it("joins clients with their own projects and payments", () => {
    const r = reports.clientsReport([{ id: "c1", legal_name: "A", status: "active" }, { id: "c2", legal_name: "Test", is_fixture: true }], [{ client_id: "c1", project_title: "Shop" }, { client_id: "cX", project_title: "Other" }], [order({}), order({ status: "created" })], NOW);
    assert.equal(r.list.rows.length, 1);
    assert.equal(r.list.rows[0][2], "Shop");
    assert.equal(r.list.rows[0][4], "₹49.00");
  });
  it("makes a PDF also when there is nothing to list, and with many rows", async () => {
    assert.match((await pages(await exportPdf(reports.paymentsReport([], {}, NOW)))).join(" "), /No payment has been received yet/);
    const many = await pages(await exportPdf(reports.paymentsReport(Array.from({ length: 90 }, (_, i) => order({ order_reference: `LIT-${i}` })), {}, NOW)));
    assert.ok(many.length > 2 && many.join(" ").includes("LIT-89"));
  });
  it("never lets a spreadsheet run typed text as a formula", () => {
    assert.equal(csvCell("=HYPERLINK(1)"), "'=HYPERLINK(1)");
    assert.equal(csvCell("+91 90000"), "'+91 90000");
    assert.equal(csvCell('a "b", c'), '"a ""b"", c"');
    assert.ok(toCsv(["அ"], [["₹"]]).startsWith("\ufeffஅ"));
  });
  it("is reserved for one account", () => {
    assert.equal(isFounderAccount({ role: "super_admin", email: "CreateWithVikash@gmail.com" }), true);
    assert.equal(isFounderAccount({ role: "super_admin", email: "admin@logicintelligencetechnologies.in" }), false);
    assert.equal(isFounderAccount({ role: "admin", email: "createwithvikash@gmail.com" }), false);
    const route = read("src/app/api/admin/export/[kind]/route.ts");
    assert.ok(route.indexOf("isFounderAccount(auth.session)") < route.indexOf("loadReport(kind)"));
    assert.match(read("src/app/admin/team/actions.ts"), /!isFounderAccount\(session\)/);
  });
});

describe("invoice written by hand", () => {
  const row = { id: "12345678-aaaa", invoice_code: "LIT-INV-2026-0009", client_name: "A", client_email: "a@example.com", amount: 10000.5, description: "Website", status: "Pending", due_date: "2027-01-05", created_at: "2026-12-25T06:00:00Z" };
  it("adds no GST and rounds in paise", () => {
    assert.deepEqual(manualInvoiceTotals([{ description: "a", quantity: 1, unitPaise: 1_000_000 }]), { subtotalPaise: 1_000_000, gstPaise: 0, totalPaise: 1_000_000 });
    assert.equal(manualInvoiceTotals([{ description: "a", quantity: 1.5, unitPaise: 333 }, { description: "b", quantity: 3, unitPaise: 10 }]).totalPaise, 530);
  });
  it("prints the lines only when they add up to the amount", () => {
    const items = [{ description: "Design", quantity: 1, unitPaise: 400_050 }, { description: "Build", quantity: 2, unitPaise: 300_000 }];
    assert.deepEqual(manualInvoiceData({ ...row, line_items: items }).items.map((i) => i.description), ["Design", "Build"]);
    assert.deepEqual(manualInvoiceData({ ...row, amount: 5, line_items: items }).items.map((i) => i.description), ["Website"]);
    assert.equal(manualInvoiceData(row).totalPayable, 10000.5);
  });
  it("the server works out the sum and the form has no sample line or tax choice", () => {
    assert.doesNotMatch(read("src/app/api/admin/invoices/route.ts"), /raw\?\.amount/);
    assert.doesNotMatch(read("src/app/admin/components/CreateInvoiceForm.tsx"), /Retainer|taxRate|useState<number>\(18\)/);
  });
});

describe("agreement PDFs", () => {
  it("write dates in words and never open a page for one line", async () => {
    assert.equal(readableDate("2026-12-25"), "25 December 2026");
    assert.equal(readableDate("2026-02-31"), "2026-02-31");
    assert.equal(readableDate("On signing"), "On signing");
    const base = { id: "1", secure_token: "t", reference_code: "LIT-AGR-TEST", agreement_category: "", recipient_name: "Meenakshi Sundaram", recipient_email: "m@example.com", recipient_org: "Kongu Nadu Precision Engineering and Automation Works", recipient_role: "Managing Partner", effective_date: "2026-12-25", compensation_or_fee: "As per Schedule A", custom_terms: "", status: "sent", created_at: "2026-12-25T04:00:00Z" };
    for (const d of ALL_30_AGREEMENTS) {
      const all = await pages((await agreementFile({ ...base, agreement_type: d.type, title: d.title } as never)).content);
      assert.ok(!all.join(" ").includes("2026-12-25"), d.type);
      assert.ok(all[all.length - 1].includes("SIGNATURE") || all[all.length - 1].split(/\s+/).length > 60, `${d.type}: last page is almost empty`);
    }
  });
});

describe("staff activation", () => {
  it("counts only permissions that are still valid and explains them in words", () => {
    const now = Date.parse("2026-12-25T00:00:00Z");
    assert.deepEqual(activeGrants([{ capability_id: "tasks.manage" }, { capability_id: "leads.read", revoked_at: "2026-12-01" }, { capability_id: "support.read", expires_at: "2026-12-24" }, { capability_id: "support.reply", expires_at: "2027-01-01" }], now), ["tasks.manage", "support.reply"]);
    assert.deepEqual(describeGrants(["tasks.manage"]).map((g) => g.label), ["My Assigned Tasks"]);
  });
  it("uses its own confirm page, only on a button press, and never the link with the session behind #", () => {
    for (const file of ["src/lib/workspaces/service.ts", "src/lib/workspaces/role-provisioning.ts", "src/lib/workspaces/activation.ts"]) assert.doesNotMatch(read(file), /action_link/, file);
    assert.match(read("src/app/auth/confirm/page.tsx"), /method="post"/);
    assert.doesNotMatch(read("src/app/auth/confirm/open/route.ts"), /export async function GET/);
    assert.ok(isConfirmLinkType("magiclink") && !isConfirmLinkType("sms") && !isTokenHash("a b") && isTokenHash("pkce_" + "a".repeat(50)));
  });
  it("a failed step is undone, the role is given last, and no phone number is invented", () => {
    const s = read("src/lib/workspaces/role-provisioning.ts");
    assert.ok(s.indexOf('saved("role"') > s.indexOf('saved("permissions"'));
    assert.doesNotMatch(s, /\+910000000000|Math\.random/);
    assert.ok(!existsSync("src/app/admin/team/invite-dialog.tsx"));
  });
  it("nobody gets in while the check for a suspension has no answer", () => {
    const s = read("src/lib/auth/session.ts");
    assert.match(s, /if \(wsError\) return null;/);
    assert.match(s, /if \(empError\) return null;/);
  });
});

describe("only real information", () => {
  it("the status page and the dashboard show nothing that is not measured or not in use", () => {
    const status = read("src/app/admin/status/page.tsx");
    assert.doesNotMatch(status, /99\.9|Uptime SLA|&lt; 20 ms/);
    assert.match(status, /checkRedis\(\)/);
    assert.doesNotMatch(read("src/app/api/admin/system-health/route.ts"), /prismaPostgres|axiom|vercelBlob|edgeConfig|OBSERVABILITY/);
  });
  it("a chat contact without an address never gets an email and shows none", () => {
    const { realEmail } = req(process.cwd() + "/src/lib/omnichannel/contact-email.ts") as typeof import("../../src/lib/omnichannel/contact-email");
    const { isValidEmail } = req(process.cwd() + "/src/lib/email/validation.ts") as typeof import("../../src/lib/email/validation");
    assert.equal(realEmail("whatsapp-91@channel.invalid"), "");
    assert.equal(realEmail("a@example.com"), "a@example.com");
    assert.equal(isValidEmail("whatsapp-91@channel.invalid"), false);
    assert.equal(isValidEmail("a@example.com"), true);
  });
});

describe("a client sees all of their own records and nobody else's", () => {
  it("the identity comes from the confirmed sign-in email, and special letters are not wildcards", () => {
    const { exactIlike } = req(process.cwd() + "/src/lib/supabase/exact-ilike.ts") as typeof import("../../src/lib/supabase/exact-ilike");
    assert.equal(exactIlike("a_b%c\\@x.in"), "a\\_b\\%c\\\\@x.in");
    const identity = read("src/lib/auth/client-identity.ts");
    assert.doesNotMatch(identity, /profile\?*\.email/);
    assert.match(identity, /email_confirmed_at/);
    assert.match(read("src/lib/auth/client-auth.ts"), /!user\.email_confirmed_at/);
    assert.match(read("supabase/migrations/20261225190000_profile_email_on_insert.sql"), /before insert on public\.profiles/);
  });
  it("no query matches a typed address without escaping it", () => {
    const { execSync } = req("node:child_process") as typeof import("node:child_process");
    const hits = execSync("grep -rnE \"\\.ilike\\(['\\\"][a-z_]*email['\\\"], *(email|userEmail|normalizedEmail|profile)\" src || true").toString().split("\n").filter(Boolean);
    const raw = hits.filter((l) => !/exactIlike/.test(l) && !/exactIlike/.test(read(l.split(":")[0])));
    assert.deepEqual(raw, []);
  });
  it("the documents page lists agreements, invoices, receipts, project documents and issued files", () => {
    const s = read("src/lib/client-portal/documents.ts");
    for (const table of ["digital_agreements", "financial_documents", "client_documents", "client_engagements"]) assert.ok(s.includes(`"${table}"`), table);
    assert.match(s, /identity\.role === "client" \? identity\.engagementIds : \[\]/);
    const route = read("src/app/api/client/documents/[id]/route.ts");
    assert.match(route, /\.eq\("client_id", clientId\)\.eq\("status", "issued"\)/);
  });
  it("clients read no security promise that the company cannot prove", () => {
    for (const file of ["src/app/client/documents/page.tsx", "src/app/client/components/ClientPortalShell.tsx", "src/app/client/support/page.tsx", "src/lib/leads/service-taxonomy.ts"]) {
      assert.doesNotMatch(read(file).replace(/\/\\b.*\\b\/i?/g, ""), /SOC-2 Ready|SOC2-ready|Zero-knowledge|Tenant Isolated|HIPAA compliance|Strict HIPAA/, file);
    }
  });
});
