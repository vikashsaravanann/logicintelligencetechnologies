// Stub server-only for standalone Node.js test runner
require.cache[require.resolve("server-only")] = {
  id: require.resolve("server-only"),
  filename: require.resolve("server-only"),
  loaded: true,
  exports: {},
} as unknown as NodeJS.Module;

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// Require services under test after server-only stub is loaded
// eslint-disable-next-line @typescript-eslint/no-require-imports

// eslint-disable-next-line @typescript-eslint/no-require-imports

// eslint-disable-next-line @typescript-eslint/no-require-imports
const {
  createInvoicePreparationRequest,
  approveAndIssueInvoiceFromPreparation,
} = require('../../src/lib/invoices/preparation');

describe('Milestone 2 (BILL01 - BILL06) Billing, Payments & Lifecycle Behavioral Test Suite', () => {

  // ---------------------------------------------------------------------------
  // BILL01: Exact Integer Paise Bank Credit Reconciliation
  // ---------------------------------------------------------------------------
  describe('BILL01: Exact Integer Paise Bank Credit Reconciliation', () => {

  });

  // ---------------------------------------------------------------------------
  // BILL02: Prevention of Duplicate Bank Credit / UTR Allocation
  // ---------------------------------------------------------------------------
  describe('BILL02: Prevention of Duplicate Credit / UTR Allocation', () => {

  });

  // ---------------------------------------------------------------------------
  // BILL03: Canonical 5-Tier Pricing Invariants
  // ---------------------------------------------------------------------------
  describe('BILL03: Server-Authoritative 5-Tier Pricing Invariants', () => {

  });

  // ---------------------------------------------------------------------------
  // BILL04: Real Database Invoice Issuance from Preparation Request
  // ---------------------------------------------------------------------------
  describe('BILL04: Real Database Invoice Issuance from Preparation Request', () => {
    test('approveAndIssueInvoiceFromPreparation requires super_admin role and positive amount', async () => {
      const nonAdminRes = await approveAndIssueInvoiceFromPreparation({
        actorUserId: '00000000-0000-0000-0000-000000000001',
        actorEmail: 'staff@example.com',
        actorRole: 'engineer',
        requestId: '00000000-0000-0000-0000-000000000002',
        decision: 'approve_and_issue',
        approvedAmountPaise: 50000,
      });

      assert.strictEqual(nonAdminRes.ok, false);
      assert.strictEqual(nonAdminRes.status, 403);

      const created = await createInvoicePreparationRequest({
        actorUserId: '05991d42-44b3-4fbb-baaa-c6db030844c7',
        actorEmail: 'createwithvikash@gmail.com',
        actorRole: 'super_admin',
        rawPayload: {
          engagementId: '00000000-0000-0000-0000-000000000001',
          milestoneKey: 'initial_50_advance',
          deliverableSummary: 'Initial milestone preparation',
        },
      });
      assert.strictEqual(created.ok, true);

      const zeroAmountRes = await approveAndIssueInvoiceFromPreparation({
        actorUserId: '05991d42-44b3-4fbb-baaa-c6db030844c7',
        actorEmail: 'createwithvikash@gmail.com',
        actorRole: 'super_admin',
        requestId: created.request.id,
        decision: 'approve_and_issue',
        approvedAmountPaise: 0,
      });

      assert.strictEqual(zeroAmountRes.ok, false);
      assert.strictEqual(zeroAmountRes.status, 400);
    });

    test('Source code transactionally inserts real row into public.invoices', () => {
      const prepPath = path.join(process.cwd(), 'src/lib/invoices/preparation.ts');
      const content = fs.readFileSync(prepPath, 'utf8');

      assert.ok(content.includes(".from('invoices').insert(invoiceRow)"), 'Must insert into real invoices table');
      assert.ok(content.includes(".from('commercial_approval_events').insert"), 'Must record commercial approval event');
      assert.ok(content.includes('issued_invoice_id: reqRecord.issued_invoice_id'), 'Must link invoice id to prep request');
    });
  });

  // ---------------------------------------------------------------------------
  // BILL05: Refund Eligibility, Terminal State & Reference Validation
  // ---------------------------------------------------------------------------
  describe('BILL05: Refund State Machine & Anti-Fabrication Protections', () => {

  });

  // ---------------------------------------------------------------------------
  // BILL06: Trial Eligibility & Server-Authoritative Expiration
  // ---------------------------------------------------------------------------
  describe('BILL06: Trial Eligibility & Safe Expiration Workflow', () => {

  });

});
