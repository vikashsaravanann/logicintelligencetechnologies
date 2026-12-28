// Stub server-only for standalone Node.js test runner
require.cache[require.resolve("server-only")] = {
  id: require.resolve("server-only"),
  filename: require.resolve("server-only"),
  loaded: true,
  exports: {},
} as unknown as NodeJS.Module;

import { beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";

import { fakeAdmin, type Tables } from "../fixtures/fake-supabase";
import { STEPS, stepOfKey, type StepKey } from "../../src/lib/projects/steps";
import { COMPANY } from "../../src/config/company";
import {
  generateTaxInvoicePdf,
  generatePaymentReceiptPdf,
  LIT_CREDENTIALS,
  TaxInvoiceData,
  PaymentReceiptData,
  computeSha256,
} from "../../src/lib/pdf/invoice-receipt-generator";

const stub = (path: string, exports: Record<string, unknown>) => { const id = require.resolve(path); require.cache[id] = { id, filename: id, loaded: true, exports } as unknown as NodeJS.Module; };
const db: Tables = {}, mails: { to: string; subject: string }[] = [], ID = "33333333-3333-4333-8333-333333333333";
let signedIn = true;
process.env.RESOURCE_ACCESS_SECRET = "only-for-this-test";
stub("../../src/lib/supabase/admin", { supabaseAdmin: { ...fakeAdmin(db), storage: { from: () => ({ upload: async () => ({ error: null }) }) } }, isAdminClientConfigured: () => true });
stub("../../src/lib/auth/session", { requireCapabilityApi: async () => (signedIn ? { ok: true, session: { userId: "u1", email: "founder@example.org", role: "super_admin" } } : { ok: false, status: 401, message: "Sign in." }), getStaffSession: async () => null });
stub("../../src/lib/admin/audit", { recordAdminAction: async () => undefined });
stub("../../src/lib/email/send-email", { sendEmail: async (m: (typeof mails)[number]) => { mails.push(m); return { success: true, message: "ok" }; } });
stub("../../src/lib/orders/service", { projectNews: async () => undefined });
const record = async (body: Record<string, unknown>): Promise<Response> => {
  const { NextRequest } = require("next/server") as typeof import("next/server");
  const { POST } = require("../../src/app/api/admin/payments/reconcile/route") as typeof import("../../src/app/api/admin/payments/reconcile/route");
  return POST(new NextRequest("https://lit.test/api/admin/payments/reconcile", { method: "POST", body: JSON.stringify(body) }));
};
const stage = (key: StepKey) => db.engagement_stages.find((s) => s.stage_key === key)!, state = (key: StepKey) => stage(key).status;
/** The project stands at this step. */
const at = (key: StepKey) => { const today = stepOfKey(key).number; db.engagement_stages = STEPS.map((s) => ({ id: `s-${s.key}`, engagement_id: ID, stage_key: s.key, ordinal: s.number, status: s.number < today ? "approved" : s.number === today ? "available" : "locked", snapshot: {}, updated_at: "2026-12-28T00:00:00.000Z" })); };

describe("Admin & Payment Workflows Verification", () => {
  describe("1. Corporate Identity & Payment Credentials Verification", () => {
    it("ensures MSME Udyam registration matches UDYAM-TN-03-0345274 across all sources", () => {
      assert.equal(COMPANY.registration.msmeUdyamNumber, "UDYAM-TN-03-0345274");
      assert.equal(LIT_CREDENTIALS.msmeUdyamNumber, "UDYAM-TN-03-0345274");
      assert.equal(COMPANY.registration.enterpriseName, "LOGIC INTELLIGENCE TECHNOLOGIES");
    });


    it("ensures SAC code for IT & Software Services is 998315", () => {
      assert.equal(LIT_CREDENTIALS.sacCode, "998315");
      assert.equal(LIT_CREDENTIALS.sacDescription, "Information Technology & Software Services");
    });
  });

  describe("2. A bank transfer, recorded by the founder in Admin", () => {
    beforeEach(() => {
      for (const t of Object.keys(db)) delete db[t];
      mails.length = 0; signedIn = true;
      db.client_engagements = [{ id: ID, engagement_ref: "ENG-1", client_id: null, company_name: "Asha Stores", contact_name: "Asha", contact_email: "asha@example.com", contact_phone: null, project_title: "Online shop", current_stage: "initial-invoice", status: "active", metadata: { contract_subtotal: 25000, gst_applicable: false }, updated_at: "2026-12-28T00:00:00.000Z" }];
      at("initial-invoice");
    });

    it("needs the founder, a payment step and a reference", async () => {
      signedIn = false;
      assert.equal((await record({ engagementRef: "ENG-1", stageKey: "initial-invoice", transactionRef: "UTR-1" })).status, 401);
      signedIn = true;
      assert.equal((await record({ engagementRef: "ENG-1", stageKey: "checklist", transactionRef: "UTR-1" })).status, 400);
      assert.equal((await record({ engagementRef: "ENG-1", stageKey: "initial-invoice", transactionRef: "  " })).status, 400);
      assert.equal((await record({ engagementRef: "ENG-NONE", stageKey: "initial-invoice", transactionRef: "UTR-1" })).status, 400);
      assert.equal(state("initial-invoice"), "available");
    });
    it("a payment cannot be recorded before its step is open", async () => {
      assert.equal((await record({ engagementRef: "ENG-1", stageKey: "final-payment", transactionRef: "UTR-1" })).status, 400);
      at("sow");
      assert.equal((await record({ engagementRef: "ENG-1", stageKey: "initial-invoice", transactionRef: "UTR-1" })).status, 400);
      assert.deepEqual([state("initial-invoice"), state("final-payment")], ["locked", "locked"]);
    });
    it("the advance opens the onboarding, for exactly the half that is due, whatever amount is sent along", async () => {
      const res = await record({ engagementRef: "ENG-1", stageKey: "initial-invoice", transactionRef: "UTR-1", verifiedAmount: 1, receivedPaise: 1, amount: "1" });
      assert.equal(res.status, 200, JSON.stringify(await res.clone().json()));
      assert.deepEqual([state("initial-invoice"), state("onboarding"), state("development")], ["verified", "available", "locked"]);
      const paid = (stage("initial-invoice").snapshot as { paid: { paise: number; reference: string; by: string } }).paid;
      assert.deepEqual([paid.paise, paid.reference, paid.by], [1_250_000, "UTR-1", "founder@example.org"]);
    });
    it("the same transfer twice counts once, and the client hears it once", async () => {
      const send = () => record({ engagementRef: "ENG-1", stageKey: "initial-invoice", transactionRef: "UTR-1" });
      await send();
      const told = mails.length, at1 = JSON.stringify(stage("initial-invoice").snapshot);
      assert.equal((await send()).status, 200);
      assert.equal(mails.length, told);
      assert.equal(JSON.stringify(stage("initial-invoice").snapshot), at1);
      assert.equal(mails.filter((m) => m.to === "asha@example.com").length, 1);
    });
    it("the final payment opens the handover, and both halves are the whole price", async () => {
      await record({ engagementRef: "ENG-1", stageKey: "initial-invoice", transactionRef: "UTR-1" });
      const first = (stage("initial-invoice").snapshot as { paid: { paise: number } }).paid.paise;
      at("final-payment");
      assert.equal((await record({ engagementRef: "ENG-1", stageKey: "final-payment", transactionRef: "UTR-2" })).status, 200);
      assert.deepEqual([state("final-payment"), state("handover")], ["verified", "available"]);
      assert.equal(first + (stage("final-payment").snapshot as { paid: { paise: number } }).paid.paise, 2_500_000);
    });
    it("without an agreed price nothing is recorded", async () => {
      db.client_engagements[0].metadata = {};
      assert.equal((await record({ engagementRef: "ENG-1", stageKey: "initial-invoice", transactionRef: "UTR-1" })).status, 400);
      assert.equal(state("initial-invoice"), "available");
    });
  });

  describe("3. Dual-Document PDF Generation (Tax Invoice & Payment Receipt)", () => {
    const sampleClient = {
      legalName: "Acme Healthcare Systems",
      attentionName: "Dr. Rajesh Sundaram, Managing Director",
      billingAddress: ["42 Cyber Tech Park, Mill Road", "Peelamedu"],
      cityStatePin: "Coimbatore, Tamil Nadu 641004, India",
      email: "accounts@acmehealthcare.com",
      phone: "+91 98421 55678",
      gstin: "33AABCA1234F1Z8",
    };

    const sampleItem = {
      description: "Enterprise Architecture & Discovery Milestone (50-Point Scope)",
      subDescription: "Step 4 Advance payment · Core Cloud Infrastructure, Security Posture & Architecture",
      quantity: 1,
      unitPrice: 150000.0,
      taxRatePercent: 18,
      amount: 150000.0,
    };

    it("generates cryptographically verified Tax Invoice PDF", async () => {
      const invoiceData: TaxInvoiceData = {
        invoiceNumber: "LIT-INV-2026-UNIT",
        dateIssued: "October 15, 2026",
        dueDate: "October 22, 2026",
        placeOfSupply: "Tamil Nadu (Code 33)",
        milestoneRef: "Step 4: Advance payment",
        client: sampleClient,
        items: [sampleItem],
        taxType: "INTRA_STATE",
        subtotal: 150000.0,
        cgstAmount: 13500.0,
        sgstAmount: 13500.0,
        totalTaxAmount: 27000.0,
        totalPayable: 177000.0,
        status: "pending",
        amountDue: 177000.0,
      };

      const result = await generateTaxInvoicePdf(invoiceData);

      assert.ok(result.buffer instanceof Buffer, "Must produce a Node.js Buffer");
      assert.ok(result.bytes instanceof Uint8Array, "Must produce a Uint8Array");
      assert.ok(result.bytes.length > 1000, "PDF must have non-trivial size");
      assert.equal(result.pageCount, 1, "A4 Tax invoice should be 1 page");

      // Verify PDF magic bytes '%PDF-'
      const magic = result.buffer.toString("utf8", 0, 5);
      assert.equal(magic, "%PDF-", "Generated file must start with %PDF- header");

      // Verify SHA-256 hash integrity
      const expectedHash = computeSha256(result.bytes);
      assert.equal(result.sha256, expectedHash, "Result SHA256 must match computed digest");
    });

    it("generates cryptographically verified Payment Receipt PDF", async () => {
      const receiptData: PaymentReceiptData = {
        receiptNumber: "LIT-REC-2026-UNIT",
        invoiceNumber: "LIT-INV-2026-UNIT",
        datePaid: "October 15, 2026",
        placeOfSupply: "Tamil Nadu (Code 33)",
        milestoneRef: "Step 4: Advance payment",
        client: sampleClient,
        items: [sampleItem],
        taxType: "INTRA_STATE",
        subtotal: 150000.0,
        cgstAmount: 13500.0,
        sgstAmount: 13500.0,
        totalTaxAmount: 27000.0,
        totalAmount: 177000.0,
        amountPaid: 177000.0,
        paymentHistory: [
          {
            paymentMethod: "UPI Manual Transfer",
            paymentDate: "October 15, 2026",
            utrReference: "428910398471",
            receivingBankRef: "AXIS BANK / PTAXIS (S VIKASH)",
            amountPaid: 177000.0,
            receiptNumber: "LIT-REC-2026-UNIT",
          },
        ],
      };

      const result = await generatePaymentReceiptPdf(receiptData);

      assert.ok(result.buffer instanceof Buffer, "Must produce a Node.js Buffer");
      assert.ok(result.bytes instanceof Uint8Array, "Must produce a Uint8Array");
      assert.ok(result.bytes.length > 1000, "PDF must have non-trivial size");
      assert.equal(result.pageCount, 1, "Payment receipt should be 1 page");

      // Verify PDF magic bytes '%PDF-'
      const magic = result.buffer.toString("utf8", 0, 5);
      assert.equal(magic, "%PDF-", "Generated file must start with %PDF- header");

      // Verify SHA-256 hash integrity
      const expectedHash = computeSha256(result.bytes);
      assert.equal(result.sha256, expectedHash, "Result SHA256 must match computed digest");
    });
  });
});
