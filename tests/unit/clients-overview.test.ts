/** The admin list of clients: one row each, with projects, step, money and last activity. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { buildClientRows, rupeesTextToPaise } from "../../src/app/admin/clients/overview";

const client = { id: "c1", client_code: "CL-1", legal_name: "Asha Stores", display_name: null, contact_name: "Asha", contact_email: "asha@example.com", status: "active", created_at: "2026-12-01T00:00:00Z" };
const project = (id: string, created: string, more = {}) => ({ id, client_id: "c1", contact_phone: "+91 98765 43210", status: "active", current_stage: "sow", created_at: created, updated_at: created, ...more });

test("a client row shows the newest project, the money of both ways of paying and the last activity", () => {
  const [row] = buildClientRows(
    [client],
    [project("e1", "2026-12-02T00:00:00Z"), project("e2", "2026-12-10T00:00:00Z", { current_stage: "development" })],
    [
      { client_id: null, customer_email: "Asha@Example.com", total_paise: 100_000, paid_at: "2026-12-20T00:00:00Z" },
      { client_id: "other", customer_email: "asha@example.com", total_paise: 999, paid_at: null },
    ],
    [
      { engagement_id: "e1", snapshot: { bank_verified: true, reconciled_by: "Founder", verified_amount: "₹37,500.50", reconciled_at: "2026-12-05T00:00:00Z" } },
      // An online payment is counted by its order, never twice.
      { engagement_id: "e1", snapshot: { bank_verified: true, reconciled_by: "Cashfree (automatic)", verified_amount: "₹1,000.00" } },
    ],
  );
  assert.equal(row.engagements, 2);
  assert.equal(row.current?.engagementId, "e2");
  assert.equal(row.current?.label, "6/9 Development");
  assert.equal(row.phone, "+91 98765 43210");
  assert.equal(row.paidPaise, 100_000 + 3_750_050);
  assert.equal(row.lastActivity, "2026-12-20T00:00:00Z");
});

test("a client without a project has no step and no money", () => {
  const [row] = buildClientRows([{ ...client, contact_email: null }], [], [{ client_id: null, customer_email: "", total_paise: 5, paid_at: null }]);
  assert.deepEqual([row.engagements, row.current, row.paidPaise, row.lastActivity], [0, null, 0, client.created_at]);
});

test("rupee text becomes exact paise", () => {
  assert.deepEqual([rupeesTextToPaise("₹1,18,000"), rupeesTextToPaise("₹0.05"), rupeesTextToPaise("Rs. 12.5"), rupeesTextToPaise("")], [11_800_000, 5, 1250, 0]);
});
