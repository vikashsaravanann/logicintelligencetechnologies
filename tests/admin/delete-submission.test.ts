/** Enquiries and applications can be deleted by the Super Admin only, together with the résumé, and nothing else is touched. */
require.cache[require.resolve("server-only")] = { id: "server-only", filename: "server-only", loaded: true, exports: {} } as unknown as NodeJS.Module;
import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { fakeAdmin, type Tables } from "../fixtures/fake-supabase";

const db: Tables = {};
const failing = new Set<string>();
const removed: string[] = [];
const audit: string[] = [];
let role = "super_admin";
const stub = (path: string, exports: object) => { const id = require.resolve(path); require.cache[id] = { id, filename: id, loaded: true, exports } as unknown as NodeJS.Module; };
stub("../../src/lib/supabase/admin", { supabaseAdmin: { ...fakeAdmin(db, { failing }), storage: { from: (bucket: string) => ({ remove: async (paths: string[]) => { removed.push(...paths.map((path) => `${bucket}/${path}`)); return { error: null }; } }) } } });
stub("../../src/lib/auth/session", { requireCapabilityAction: async () => ({ userId: "u1", email: "x@example.com", role }) });
stub("../../src/lib/admin/audit", { recordAdminAction: async (entry: { outcome: string }) => { audit.push(entry.outcome); return { ok: true }; } });
stub("next/cache", { revalidatePath: () => undefined });

const LEAD = "11111111-1111-4111-8111-111111111111", OTHER = "22222222-2222-4222-8222-222222222222";
const remove = async (kind: string, id: string) => (await import("../../src/app/admin/intake/delete-actions")).deleteSubmission({ kind: kind as "lead", id });

describe("deleting an enquiry or application", () => {
  beforeEach(() => {
    role = "super_admin";
    removed.length = audit.length = 0;
    failing.clear();
    Object.assign(db, {
      contact_leads: [{ id: LEAD, message: "Role: Intern\nRESUME_PATH: resumes/1-cv.pdf\nAGREEMENT_TYPE: internship" }, { id: OTHER, message: "Hello" }],
      payment_orders: [{ id: "o1", lead_id: LEAD }], digital_agreements: [{ id: "a1", source_lead_id: LEAD }],
    });
  });

  it("removes the entry and its résumé, and keeps payments, agreements and other entries", async () => {
    assert.deepEqual(await remove("application", LEAD), { ok: true });
    assert.deepEqual(db.contact_leads.map((row) => row.id), [OTHER]);
    assert.deepEqual(removed, ["careers-resumes/resumes/1-cv.pdf"]);
    assert.equal(db.payment_orders.length + db.digital_agreements.length, 2);
    assert.deepEqual(audit, ["succeeded"]);
  });

  it("is refused for everybody except the Super Admin", async () => {
    for (role of ["admin", "operations", "support"]) assert.equal((await remove("lead", LEAD)).ok, false);
    assert.equal(db.contact_leads.length, 2);
    assert.deepEqual(new Set(audit), new Set(["denied"]));
  });

  it("says so when it did not work, and never deletes from another table", async () => {
    failing.add("contact_leads");
    assert.equal((await remove("lead", LEAD)).ok, false);
    failing.clear();
    assert.equal((await remove("payment", LEAD)).ok, false);
    assert.equal(db.contact_leads.length, 2);
  });
});
