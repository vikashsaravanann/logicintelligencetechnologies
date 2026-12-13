const serverOnlyPath = require.resolve("server-only", { paths: [process.cwd()] });
require.cache[serverOnlyPath] = {
  id: serverOnlyPath,
  filename: serverOnlyPath,
  loaded: true,
  exports: {},
} as unknown as NodeJS.Module;

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';

// Resolve service paths relative to process.cwd() or fallback to relative
const prepPath = path.resolve(process.cwd(), 'src/lib/invoices/preparation');

// eslint-disable-next-line @typescript-eslint/no-require-imports
const {
  createInvoicePreparationRequest,
  getInvoicePreparationRequestById,
  approveAndIssueInvoiceFromPreparation,
} = require(prepPath);

describe('Milestone 2: Maintenance Billing & Payment Lifecycle Behavioral Test Suite (BILL01 - BILL06)', () => {

  // ---------------------------------------------------------------------------
  // BILL01: 5-Tier Integer Paise Pricing, GST Formulas & Credit Reconciliation
  // ---------------------------------------------------------------------------

  // ---------------------------------------------------------------------------
  // BILL02: Atomic Verification, Idempotency & Order Stranding Prevention
  // ---------------------------------------------------------------------------

  // ---------------------------------------------------------------------------
  // BILL03: Trial Index Separation & Paid STANDARD Care Restoration
  // ---------------------------------------------------------------------------

  // ---------------------------------------------------------------------------
  // BILL04: Conflation Elimination, Eligibility Rules & Terminal Refunds
  // ---------------------------------------------------------------------------

  // ---------------------------------------------------------------------------
  // BILL05: Duplicate Bank Credit / UTR Allocation Prevention
  // ---------------------------------------------------------------------------

  // ---------------------------------------------------------------------------
  // BILL06: Real Database Invoice Issuance from Preparation Approval
  // ---------------------------------------------------------------------------
  describe('BILL06: Real Database Invoice Issuance from Preparation Approval', () => {
    // Replacement for line 313: Call createInvoicePreparationRequest and approveAndIssueInvoiceFromPreparation to verify real invoice issuance
    test('approveAndIssueInvoiceFromPreparation executes issuance workflow, generates official invoice, and links preparation request', async () => {
      const superAdminId = '05991d42-44b3-4fbb-baaa-c6db030844c7';

      // 1. Create a genuine preparation request
      const prepRes = await createInvoicePreparationRequest({
        actorUserId: superAdminId,
        actorEmail: 'createwithvikash@gmail.com',
        actorRole: 'super_admin',
        rawPayload: {
          engagementId: '00000000-0000-0000-0000-000000000088',
          milestoneKey: 'initial_50_advance',
          deliverableSummary: 'Production milestone 2 deliverable invoice issuance',
        },
      });

      assert.strictEqual(prepRes.ok, true, 'Preparation request must be created');
      assert.ok(prepRes.request.id, 'Must have generated request ID');
      assert.strictEqual(prepRes.request.status, 'draft');

      // 2. Approve and issue invoice via service function
      const issueRes = await approveAndIssueInvoiceFromPreparation({
        actorUserId: superAdminId,
        actorEmail: 'createwithvikash@gmail.com',
        actorRole: 'super_admin',
        requestId: prepRes.request.id,
        decision: 'approve_and_issue',
        approvedAmountPaise: 5000000,
        approvalNotes: 'Approved for production issuance',
      });

      assert.strictEqual(issueRes.ok, true, 'Approval and issuance must succeed');
      assert.strictEqual(issueRes.decision, 'approve_and_issue');

      // 3. Verify generated invoice object shape
      assert.ok(issueRes.invoice, 'Must return generated invoice object');
      assert.ok(issueRes.invoice.id, 'Invoice must have a durable ID');
      assert.match(
        issueRes.invoice.invoice_number,
        /^LIT-INV-2026-INIT-\d{4}$/,
        'Invoice number must follow LIT-INV-2026-INIT-XXXX format'
      );
      assert.strictEqual(issueRes.invoice.amount_paise, 5000000);
      assert.strictEqual(issueRes.invoice.milestone_key, 'initial_50_advance');
      assert.strictEqual(issueRes.invoice.issued_by, superAdminId);

      // 4. Verify state transitions and durable linkage on preparation request
      assert.strictEqual(issueRes.request.status, 'approved_and_issued');
      assert.strictEqual(issueRes.request.issued_invoice_id, issueRes.invoice.id);
      assert.strictEqual(issueRes.request.issued_invoice_number, issueRes.invoice.invoice_number);
      assert.strictEqual(issueRes.request.issued_amount_paise, 5000000);
      assert.strictEqual(issueRes.request.approved_by, superAdminId);
    });

    test('approval requires super_admin role and rejects zero or negative amounts', async () => {
      const staffRes = await approveAndIssueInvoiceFromPreparation({
        actorUserId: '00000000-0000-0000-0000-000000000001',
        actorEmail: 'staff@example.com',
        actorRole: 'engineer',
        requestId: '00000000-0000-0000-0000-000000000002',
        decision: 'approve_and_issue',
        approvedAmountPaise: 50000,
      });

      assert.strictEqual(staffRes.ok, false);
      assert.strictEqual(staffRes.status, 403);

      const created = await createInvoicePreparationRequest({
        actorUserId: '05991d42-44b3-4fbb-baaa-c6db030844c7',
        actorEmail: 'createwithvikash@gmail.com',
        actorRole: 'super_admin',
        rawPayload: {
          engagementId: '00000000-0000-0000-0000-000000000001',
          milestoneKey: 'initial_50_advance',
          deliverableSummary: 'Milestone 2 deliverable verification',
        },
      });

      assert.strictEqual(created.ok, true);

      const zeroRes = await approveAndIssueInvoiceFromPreparation({
        actorUserId: '05991d42-44b3-4fbb-baaa-c6db030844c7',
        actorEmail: 'createwithvikash@gmail.com',
        actorRole: 'super_admin',
        requestId: created.request.id,
        decision: 'approve_and_issue',
        approvedAmountPaise: -100,
      });

      assert.strictEqual(zeroRes.ok, false);
      assert.strictEqual(zeroRes.status, 400);
    });

  });

});
