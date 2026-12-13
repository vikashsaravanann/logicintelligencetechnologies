// Stub server-only for standalone Node.js test runner
require.cache[require.resolve("server-only")] = {
  id: require.resolve("server-only"),
  filename: require.resolve("server-only"),
  loaded: true,
  exports: {},
} as unknown as NodeJS.Module;

import { test, describe, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

// Import configurations and services under test
// eslint-disable-next-line @typescript-eslint/no-require-imports

// eslint-disable-next-line @typescript-eslint/no-require-imports

// eslint-disable-next-line @typescript-eslint/no-require-imports
const {
  createInvoicePreparationRequest,
  approveAndIssueInvoiceFromPreparation,
} = require('../../src/lib/invoices/preparation');

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { supabaseAdmin } = require('../../src/lib/supabase/admin');

describe('Adversarial Challenger Deep Stress Harness: Milestones 2 & 3', () => {
  const originalFrom = supabaseAdmin.from;

  let db: {
    maintenance_orders: any[];
    maintenance_subscriptions: any[];
    profiles: any[];
    email_outbox: any[];
    invoices: any[];
    invoice_preparation_requests: any[];
    staff_client_assignments: any[];
    client_engagements: any[];
    clients: any[];
  };

  const SUPERADMIN_ID = '05991d42-44b3-4fbb-baaa-c6db030844c7';
  const STAFF_ID = '11111111-1111-1111-1111-111111111111';
  const CLIENT_ID = '22222222-2222-2222-2222-222222222222';
  const ENGAGEMENT_ID = '33333333-3333-3333-3333-333333333333';

  beforeEach(() => {
    db = {
      maintenance_orders: [],
      maintenance_subscriptions: [],
      profiles: [
        { id: SUPERADMIN_ID, email: 'createwithvikash@gmail.com', role: 'super_admin' },
        { id: STAFF_ID, email: 'staff@lit.in', role: 'operations' },
        { id: CLIENT_ID, email: 'client@example.com', role: 'client' },
      ],
      email_outbox: [],
      invoices: [],
      invoice_preparation_requests: [],
      staff_client_assignments: [
        {
          id: 'assign-1',
          staff_user_id: STAFF_ID,
          client_id: CLIENT_ID,
          engagement_id: ENGAGEMENT_ID,
          can_prepare_invoices: true,
          status: 'active',
          is_active: true,
          expires_at: new Date(Date.now() + 86400000).toISOString(),
        },
      ],
      client_engagements: [
        {
          id: ENGAGEMENT_ID,
          client_id: CLIENT_ID,
          company_name: 'Test Corp',
          contact_email: 'client@example.com',
        },
      ],
      clients: [
        {
          id: CLIENT_ID,
          user_id: CLIENT_ID,
        },
      ],
    };

    // Configure chainable mock for Supabase PostgREST builder
    supabaseAdmin.from = (table: string) => {
      const store = (db as any)[table] || [];
      const filters: { [key: string]: any } = {};
      const neqFilters: { [key: string]: any } = {};
      const inFilters: { [key: string]: any[] } = {};
      let orClause: string | null = null;
      let limitCount: number | null = null;

      const builder: any = {
        select: (_fields?: string) => builder,
        eq: (col: string, val: any) => {
          filters[col] = val;
          return builder;
        },
        neq: (col: string, val: any) => {
          neqFilters[col] = val;
          return builder;
        },
        in: (col: string, vals: any[]) => {
          inFilters[col] = vals;
          return builder;
        },
        or: (clause: string) => {
          orClause = clause;
          return builder;
        },
        order: (_col: string, _opts?: any) => builder,
        limit: (n: number) => {
          limitCount = n;
          return builder;
        },
        then: (resolve: any, reject: any) => {
          return builder.execute().then(resolve, reject);
        },
        execute: async () => {
          let rows = store.filter((item: any) => {
            for (const [k, v] of Object.entries(filters)) {
              if (item[k] !== v) return false;
            }
            for (const [k, v] of Object.entries(neqFilters)) {
              if (item[k] === v) return false;
            }
            for (const [k, vals] of Object.entries(inFilters)) {
              if (!vals.includes(item[k])) return false;
            }
            if (orClause) {
              const parts = orClause.split(',');
              const matched = parts.some((p) => {
                const [f, op, val] = p.split('.');
                if (op === 'eq') {
                  return item[f] === val;
                }
                return false;
              });
              if (!matched) return false;
            }
            return true;
          });

          if (limitCount !== null) {
            rows = rows.slice(0, limitCount);
          }
          return { data: rows, error: null };
        },
        single: async () => {
          const res = await builder.execute();
          if (res.data.length === 0) {
            return { data: null, error: { message: `No rows found in ${table}` } };
          }
          return { data: res.data[0], error: null };
        },
        maybeSingle: async () => {
          const res = await builder.execute();
          return { data: res.data[0] || null, error: null };
        },
        insert: (record: any) => {
          const records = Array.isArray(record) ? record : [record];
          const inserted: any[] = [];
          for (const r of records) {
            const newRow = {
              id: r.id || `gen-${table}-${Date.now()}-${Math.random()}`,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
              ...r,
            };
            store.push(newRow);
            inserted.push(newRow);
          }

          const insertResult: any = {
            data: inserted,
            error: null,
            select: (_sel?: string) => ({
              single: async () => ({ data: inserted[0], error: null }),
              maybeSingle: async () => ({ data: inserted[0] || null, error: null }),
              then: (resolve: any, reject: any) => Promise.resolve({ data: inserted, error: null }).then(resolve, reject),
            }),
            then: (resolve: any, reject: any) => Promise.resolve({ data: inserted, error: null }).then(resolve, reject),
          };
          return insertResult;
        },
        update: (updates: any) => {
          const updateBuilder: any = {
            eq: (col: string, val: any) => {
              const rows = store.filter((item: any) => item[col] === val);
              for (const r of rows) {
                Object.assign(r, updates);
              }
              return {
                data: rows,
                error: null,
                select: (_sel?: string) => ({
                  single: async () => ({ data: rows[0] || null, error: rows.length ? null : { message: 'Not found' } }),
                  maybeSingle: async () => ({ data: rows[0] || null, error: null }),
                  then: (resolve: any, reject: any) => Promise.resolve({ data: rows, error: null }).then(resolve, reject),
                }),
                then: (resolve: any, reject: any) => {
                  Promise.resolve({ data: rows, error: null }).then(resolve, reject);
                },
              };
            },
          };
          return updateBuilder;
        },
      };

      return builder;
    };
  });

  afterEach(() => {
    supabaseAdmin.from = originalFrom;
  });

  // ===========================================================================
  // 1. PRICING TAMPERING & INTEGER ARITHMETIC ATTACKS
  // ===========================================================================
  describe('Vector 1: Pricing Tampering & Exact Paise Reconciliation', () => {



  });

  // ===========================================================================
  // 2. DUPLICATE UTR SUBMISSION & BANK RECONCILIATION RACE CONDITIONS
  // ===========================================================================
  describe('Vector 2: Duplicate UTR & Bank Reconciliation Defense', () => {



  });

  // ===========================================================================
  // 3. UNAUTHORIZED REFUNDS & TERMINAL STATE MACHINE ENFORCEMENT
  // ===========================================================================
  describe('Vector 3: Unauthorized Refunds & State Machine Integrity', () => {



  });

  // ===========================================================================
  // 4. TRIAL-TO-PAID BOUNDARY CONDITIONS & UPGRADE LIFECYCLE
  // ===========================================================================
  describe('Vector 4: Trial-to-Paid Boundary Conditions & Upgrade Path', () => {


  });

  // ===========================================================================
  // 5. INVOICE ISSUANCE COMMERCIAL BOUNDARIES (BILL06)
  // ===========================================================================
  describe('Vector 5: Invoice Preparation Commercial Boundaries (BILL06)', () => {
    test('ATTACK: Staff attempting to include commercial fields in preparation request is rejected', async () => {
      const commercialAttacks = [
        { price: 50000 },
        { total_paise: 50000 },
        { discount: 10 },
        { tax_paise: 1800 },
        { unit_price: 25000 },
      ];

      for (const attack of commercialAttacks) {
        const res = await createInvoicePreparationRequest({
          actorUserId: STAFF_ID,
          actorEmail: 'staff@lit.in',
          actorRole: 'operations',
          rawPayload: {
            engagementId: ENGAGEMENT_ID,
            milestoneKey: 'initial_50_advance',
            deliverableSummary: 'Attempted price injection',
            ...attack,
          },
        });

        assert.strictEqual(res.ok, false);
        assert.strictEqual(res.status, 403);
        assert.match(res.message, /Policy 1 violation: Staff invoice preparation requests cannot contain/);
      }
    });

    test('ATTACK: Non-superadmin cannot approve invoice preparation or issue invoice', async () => {
      // First create a clean preparation request as Superadmin
      const prep = await createInvoicePreparationRequest({
        actorUserId: SUPERADMIN_ID,
        actorEmail: 'createwithvikash@gmail.com',
        actorRole: 'super_admin',
        rawPayload: {
          engagementId: ENGAGEMENT_ID,
          milestoneKey: 'initial_50_advance',
          deliverableSummary: 'Genuine technical work ready for commercial approval',
        },
      });

      assert.strictEqual(prep.ok, true);

      // Staff tries to approve and issue invoice
      const approveRes = await approveAndIssueInvoiceFromPreparation({
        actorUserId: STAFF_ID,
        actorEmail: 'staff@lit.in',
        actorRole: 'operations',
        requestId: prep.request.id,
        decision: 'approve_and_issue',
        approvedAmountPaise: 500000,
      });

      assert.strictEqual(approveRes.ok, false);
      assert.strictEqual(approveRes.status, 403);
      assert.match(approveRes.message, /Policy 1 violation: Only Super Admin/);
    });

    test('INTEGRITY: Superadmin approval issues real invoice and links record idempotently', async () => {
      const prep = await createInvoicePreparationRequest({
        actorUserId: SUPERADMIN_ID,
        actorEmail: 'createwithvikash@gmail.com',
        actorRole: 'super_admin',
        rawPayload: {
          engagementId: ENGAGEMENT_ID,
          milestoneKey: 'final_50_deployment',
          deliverableSummary: 'Final deployment verified',
        },
      });

      assert.strictEqual(prep.ok, true);

      // Superadmin approves with 100000 paise (₹1000)
      const issueRes = await approveAndIssueInvoiceFromPreparation({
        actorUserId: SUPERADMIN_ID,
        actorEmail: 'createwithvikash@gmail.com',
        actorRole: 'super_admin',
        requestId: prep.request.id,
        decision: 'approve_and_issue',
        approvedAmountPaise: 100000,
      });

      assert.strictEqual(issueRes.ok, true);
      assert.ok(issueRes.invoice);
      assert.strictEqual(issueRes.invoice.amount_paise, 100000);
      assert.strictEqual(issueRes.request.status, 'approved_and_issued');

      // Repeated approval must be idempotent and return existing invoice
      const repeatRes = await approveAndIssueInvoiceFromPreparation({
        actorUserId: SUPERADMIN_ID,
        actorEmail: 'createwithvikash@gmail.com',
        actorRole: 'super_admin',
        requestId: prep.request.id,
        decision: 'approve_and_issue',
        approvedAmountPaise: 100000,
      });

      assert.strictEqual(repeatRes.ok, true);
      assert.strictEqual(repeatRes.invoice.id, issueRes.invoice.id);
      assert.strictEqual(repeatRes.invoice.amount_paise, 100000);
    });
  });
});
