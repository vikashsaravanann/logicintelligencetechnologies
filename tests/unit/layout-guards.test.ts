import { createRequire } from "node:module";
const req = createRequire(process.cwd() + "/package.json");
const so = req.resolve("server-only");
require.cache[so] = { id: so, filename: so, loaded: true, exports: {} } as unknown as NodeJS.Module;
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

/* eslint-disable @typescript-eslint/no-require-imports */
const { generateTaxInvoicePdf, wrapText } = require("../../src/lib/pdf/invoice-receipt-generator") as typeof import("../../src/lib/pdf/invoice-receipt-generator");
const { agreementFile } = require("../../src/lib/agreements/agreement-file") as typeof import("../../src/lib/agreements/agreement-file");
const { loadPdfParse } = require("../../src/lib/logic/pdf-runtime") as typeof import("../../src/lib/logic/pdf-runtime");
/* eslint-enable @typescript-eslint/no-require-imports */
const read = (p: string) => readFileSync(p, "utf8");
const text = async (bytes: Uint8Array) => {
  const { PDFParse } = await loadPdfParse();
  return (await new PDFParse({ data: new Uint8Array(bytes) }).getText()).text;
};
const invoice = (lines: number, name = "Kongu Mills") => ({
  invoiceNumber: "LIT-INV-2026-0001", dateIssued: "25 December 2026", dueDate: "1 January 2027",
  client: { legalName: name, billingAddress: [], email: "a@example.com" },
  items: Array.from({ length: lines }, (_, i) => ({ description: `Line ${i + 1}: design and development of the agreed pages with content in two languages`, quantity: 1, unitPrice: 1000, amount: 1000 })),
  subtotal: lines * 1000, totalPayable: lines * 1000, status: "pending" as const,
});

describe("PDF text stays in its place", () => {
  it("an invoice stays on one page, and goes on to the next one when it has many lines", async () => {
    assert.equal((await generateTaxInvoicePdf(invoice(2))).pageCount, 1);
    const long = await generateTaxInvoicePdf(invoice(20));
    assert.equal(long.pageCount, 2);
    const all = await text(long.bytes);
    for (const part of ["Line 20", "Page 1 of 2", "Page 2 of 2", "Rupees Twenty Thousand Only"]) assert.ok(all.includes(part), part);
  });
  it("prints Tamil names on invoices", async () => {
    const plain = await generateTaxInvoicePdf(invoice(1));
    const tamil = await generateTaxInvoicePdf(invoice(1, "கொங்கு மில்ஸ்"));
    assert.ok(tamil.bytes.length > plain.bytes.length + 2000, "the Tamil font is embedded");
  });
  it("cuts a word that is wider than the line into pieces", () => {
    const font = { widthOfTextAtSize: (t: string) => t.length };
    assert.deepEqual(wrapText("ab abcdefghij", 4, font, 1), ["ab", "abcd", "efgh", "ij"]);
  });
  it("prints a long fee and long names completely", async () => {
    const { content } = await agreementFile({
      id: "1", secure_token: "t", reference_code: "LIT-AGR-TEST", agreement_type: "mutual-nda", agreement_category: "", title: "MUTUAL NDA", recipient_name: "Venkatasubramaniam Meenakshisundaram Ramanathan Krishnamoorthy", recipient_email: "v@example.com",
      recipient_org: "Kongu Nadu Precision Engineering, Industrial Automation and Allied Machine Tools Manufacturing Works", recipient_role: "Managing Partner", effective_date: "2026-12-25", compensation_or_fee: "Rs. 12,50,00,000 per year, payable in four equal parts", custom_terms: "", status: "sent", created_at: "2026-12-25T04:00:00Z",
    } as never);
    const all = (await text(content)).replace(/\s+/g, " ");
    assert.ok(all.includes("payable in four equal parts"));
    assert.ok((all.match(/Manufacturing Works/g) ?? []).length >= 2);
  });
});

describe("page text stays in its place", () => {
  it("long addresses wrap, and hidden table labels do not widen the page", () => {
    const css = read("src/app/styles/components-a.css");
    assert.match(css, /overflow-wrap: break-word/);
    assert.match(css, /\.overflow-x-auto \{ position: relative; \}/);
    assert.doesNotMatch(read("src/app/styles/components-b.css").split(".lit-btn-consult")[0], /nowrap/);
  });
  it("articles do not claim a review that nobody made", () => {
    for (const file of ["src/components/blog/blog-hero-console.tsx", "src/components/blog/blog-card-animation.tsx", "src/app/(marketing)/products/page.tsx"]) assert.doesNotMatch(read(file), /Peer[- ]Review|Staff Eng|100% Deterministic/, file);
  });
});

describe("the client portal and the website say the same", () => {
  it("answer times come from one place", () => {
    for (const file of ["src/app/client/(workspace)/support/page.tsx", "src/app/(marketing)/support/page.tsx"]) {
      assert.match(read(file), /SUPPORT_LEVELS/, file);
      assert.doesNotMatch(read(file), /Hour Response|< ?2 Hours|SLA Tracking|resolution SLAs/, file);
    }
  });
  it("on tablets the side menu is closed, so that the page has the full width", () => {
    for (const file of ["src/components/portal-shell/PortalFullScreenShell.tsx", "src/app/(portal)/settings/components/settings-client-shell.tsx"]) assert.doesNotMatch(read(file), /(?<![\w-])md:(flex|block|hidden)/, file);
  });
});

describe("client projects", () => {
  it("come from the projects the admin creates, not from a table that nothing fills", () => {
    const source = read("src/lib/client-portal/documents.ts");
    assert.match(source, /listClientEngagements[\s\S]*from\("client_engagements"\)[\s\S]*listClientProjects/);
    for (const file of ["src/app/client/(workspace)/projects/page.tsx", "src/app/client/(workspace)/dashboard/page.tsx", "src/app/api/client/search/route.ts"]) assert.doesNotMatch(read(file), /from\("projects"\)|listOwnRows\(portal, "projects"/, file);
    assert.match(read("src/app/client/(workspace)/dashboard/page.tsx"), /listMyProjects\(\)/);
  });
});

describe("status words are measured", () => {
  it("the mailbox page tests the sign-in instead of printing a fixed green label", () => {
    const source = read("src/app/admin/emails/mailboxes/page.tsx");
    assert.match(source, /verifySmtpConnection\(box\.key\)/);
    assert.match(source, /connection\.ok && hasSenderCredentials\(box\.key\)/);
    assert.doesNotMatch(source, /SMTP Authorized/);
  });
});

describe("tables that clients open on a phone", () => {
  it("turn into cards, and every cell with a value names its column", () => {
    for (const file of ["src/app/client/(workspace)/support/page.tsx", "src/app/client/(workspace)/invoices/page.tsx", "src/app/quotation/[token]/client-quotation-view.tsx", "src/app/admin/quotations/quotation-registry-client.tsx"]) {
      const source = read(file);
      assert.match(source, /<table className="stack-table /, file);
      const body = source.slice(source.indexOf("<tbody"), source.indexOf("</tbody>"));
      const unnamed = (body.match(/<td (?!data-label)[^>]*>/g) ?? []).filter((cell) => !/colSpan|text-right max-md:text-left/.test(cell));
      assert.deepEqual(unnamed, [], file);
    }
  });
});

describe("bookings", () => {
  it("only a real meeting link reaches the client", () => {
    const confirm = read("src/lib/bookings/confirm-consultation.ts");
    assert.match(confirm, /const meetingUrl = extractMeetLink\(/);
    assert.ok(confirm.indexOf("missing_meeting_link") < confirm.indexOf('.from("bookings")'), "nothing is saved or sent without a link");
    assert.doesNotMatch(read("src/lib/calendar/consultation-ics.ts"), /meet\.google\.com/);
  });
});

describe("error sentences", () => {
  it("never show the framework's technical notice", async () => {
    const { errorText } = await import("../../src/lib/ui/error-text.ts");
    assert.equal(errorText(new Error("An error occurred in the Server Components render. The specific message is omitted in production builds"), "Could not save."), "Could not save.");
    assert.equal(errorText(new TypeError("Failed to fetch"), "Could not save."), "Could not save.");
    assert.equal(errorText(new Error("This name is taken."), "Could not save."), "This name is taken.");
    assert.equal(errorText(null, "Could not save."), "Could not save.");
  });
});

describe("staff activity", () => {
  it("reads the time column of the audit log", () => assert.match(read("src/app/staff/activity/page.tsx"), /\.order\("occurred_at"/));
});

describe("a client asks to change a quotation", () => {
  it("the founder sees the notes and can publish the next version", () => {
    const screen = read("src/app/admin/quotations/[id]/quotation-detail-client.tsx");
    assert.match(screen, /changeRequests\.map/);
    assert.match(screen, /quotation\.status === "draft" \|\| isRevision\) &&/);
    assert.match(read("src/lib/quotations/service.ts"), /from\("quotation_revision_requests"\)/);
    assert.match(read("src/lib/quotations/db.ts"), /const nextVersionNumber = Number\(lastVersion\?\.version_number \?\? 0\) \+ 1/);
  });

  it("a coupon is saved before the lower total is shown", () => {
    const action = read("src/lib/quotations/actions.ts");
    const apply = action.slice(action.indexOf("export async function applyCouponAction"), action.indexOf("export async function acceptQuotationClientAction"));
    assert.ok(apply.indexOf(".update({") > 0 && apply.indexOf(".update({") < apply.indexOf("calculation: updatedCalc"));
    assert.match(apply, /if \(saveError \|\| !saved\?\.length\)/);
  });
});
