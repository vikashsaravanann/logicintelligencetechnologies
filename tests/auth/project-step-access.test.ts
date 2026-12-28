/**
 * Who may do what on a step of a project, asked at the real addresses /api/projects/[ref]/... with an invented database.
 * These rules guarded the old stage address too: a proven session, only his own project, no administrative order, no status
 * from outside, and no payment that is "confirmed" without money.
 */
import assert from "node:assert/strict";
import { beforeEach, describe, test } from "node:test";
import { fakeAdmin, type Tables } from "../fixtures/fake-supabase";
import { STEPS, stepOfKey, type StepKey } from "../../src/lib/projects/steps";

const stub = (path: string, exports: Record<string, unknown>) => { const id = require.resolve(path); require.cache[id] = { id, filename: id, loaded: true, exports } as unknown as NodeJS.Module; };
stub("server-only", {});
process.env.RESOURCE_ACCESS_SECRET = "only-for-this-test";
const db: Tables = {};
let me: { email: string } | null = null, staff: { userId: string; email: string; role: string } | null = null;
stub("../../src/lib/supabase/admin", { supabaseAdmin: { ...fakeAdmin(db), auth: { admin: { getUserById: async () => ({ data: { user: me && { id: "u", email: me.email, email_confirmed_at: "x", is_anonymous: false } }, error: null }) } } }, isAdminClientConfigured: () => true });
stub("../../src/lib/auth/session", { getStaffSession: async () => staff });
stub("../../src/lib/auth/client-auth", { getVerifiedClientUser: async () => (me ? { user: { id: "u" }, email: me.email } : null) });
stub("../../src/lib/ai/rate-limit", { rateLimit: async () => true, clientIp: () => "1.1.1.1" });
stub("../../src/lib/email/send-email", { sendEmail: async () => ({ success: true, message: "ok" }) });
stub("../../src/lib/staff/notifications", { notifyAssignedStaffForEngagement: async () => 0 });
stub("../../src/lib/omnichannel/founder", { notifyFounder: async () => undefined });
stub("../../src/lib/orders/service", { projectNews: async () => undefined, holdProjectQuotation: async () => null });
stub("../../src/lib/ops/failure", { recordFailure: async () => undefined });

const step = require("../../src/app/api/projects/[ref]/[step]/route") as Record<string, (req: Request, c: { params: Promise<{ ref: string; step: string }> }) => Promise<Response>>;
const correction = require("../../src/app/api/projects/[ref]/correction/route") as { POST: (req: Request, c: { params: Promise<{ ref: string }> }) => Promise<Response> };
const ID = "33333333-3333-4333-8333-333333333333", SITE = "https://lit.test";
const request = (path: string, body: unknown, headers: Record<string, string> = {}) => new Request(`${SITE}${path}`, { method: "POST", headers: { origin: SITE, host: "lit.test", "content-type": "application/json", ...headers }, body: JSON.stringify(body) });
const act = (slug: string, body: unknown, headers?: Record<string, string>) => step.POST(request(`/api/projects/ENG-1/${slug}`, body, headers), { params: Promise.resolve({ ref: "ENG-1", step: slug }) });
const correct = (body: unknown) => correction.POST(request("/api/projects/ENG-1/correction", body), { params: Promise.resolve({ ref: "ENG-1" }) });
const WISH = { kind: "software", services: [], enough: "more", what: "A small system for our stock and our bills." };
const stage = (key: StepKey) => db.engagement_stages.find((s) => s.stage_key === key)!;
const at = (key: StepKey, status = "available") => { const today = stepOfKey(key).number; db.engagement_stages = STEPS.map((s) => ({ id: `s-${s.key}`, engagement_id: ID, stage_key: s.key, ordinal: s.number, status: s.number < today ? "approved" : s.number === today ? status : "locked", snapshot: {}, updated_at: "2026-12-28T00:00:00.000Z" })); };
const states = () => JSON.stringify(db.engagement_stages.map((s) => [s.stage_key, s.status, s.snapshot]));

beforeEach(() => {
  for (const t of Object.keys(db)) delete db[t];
  me = { email: "asha@example.com" }; staff = null;
  db.client_engagements = [{ id: ID, engagement_ref: "ENG-1", client_id: null, company_name: "Asha Stores", contact_name: "Asha", contact_email: "asha@example.com", project_title: "Stock system", current_stage: "checklist", status: "active", metadata: {}, updated_at: "2026-12-28T00:00:00.000Z" }];
  db.client_identity_change_requests = [];
  at("checklist");
});

describe("AUTH05: access to a step and to a correction", () => {
  test("a step needs a verified session, and the address gives nothing to read", async () => {
    const before = states();
    me = null;
    assert.equal((await act("requirements", { do: "send", ...WISH })).status, 401);
    me = { email: "other@example.com" };
    assert.equal((await act("requirements", { do: "send", ...WISH })).status, 404, "the project of somebody else looks like none");
    me = { email: "asha@example.com" };
    assert.equal((await act("requirements", { do: "send", ...WISH }, { origin: "https://evil.example" })).status, 403, "only from our own website");
    assert.deepEqual(["GET", "PUT", "PATCH", "DELETE"].filter((m) => m in step), []);
    assert.equal(states(), before);
  });
  test("a correction: who asks comes from the session, never from the form, and only for his own project", async () => {
    const form = { step: "agreement", wrong: "Asha Store", right: "Asha Stores", name: "Somebody Else", email: "attacker@example.com", requestedBy: "attacker@example.com", requested_by: "attacker@example.com" };
    me = null;
    assert.equal((await correct(form)).status, 401);
    me = { email: "other@example.com" };
    assert.equal((await correct(form)).status, 404);
    assert.equal(db.client_identity_change_requests.length, 0);
    me = { email: "asha@example.com" };
    assert.equal((await correct(form)).status, 200);
    assert.deepEqual([db.client_identity_change_requests[0].requested_by, db.client_identity_change_requests[0].status], ["asha@example.com", "pending"]);
    assert.equal(db.client_engagements[0].company_name, "Asha Stores", "a request changes nothing by itself");
  });
});

describe("AUTH06: no administrative order, no status, no payment from outside", () => {
  test("a client cannot run an administrative approval or override", async () => {
    at("sow", "under_review");
    const before = states();
    for (const s of STEPS) for (const what of ["approve", "admin_approve_stage", "admin_override_status", "askChange", "progress", "ready", "changePrice", "reopen", "finish", "constructor", "__proto__"]) {
      const res = await act(s.slug, { do: what, action: what, step: s.key, paise: 100, unlockNext: true });
      assert.equal(res.status, 404, `${s.slug}: ${what}`);
    }
    assert.equal(states(), before);
  });
  test("our own people look, but never act in the name of the client", async () => {
    me = null;
    const before = states();
    for (const who of [{ userId: "a", email: "boss@example.com", role: "super_admin" }, { userId: "b", email: "person@example.com", role: "operations" }]) {
      staff = who;
      db.staff_client_assignments = [{ id: "x", staff_user_id: "b", engagement_id: ID, status: "active", expires_at: null }];
      assert.equal((await act("requirements", { do: "send", ...WISH })).status, 403, who.role);
    }
    db.staff_client_assignments = [];
    assert.equal((await act("requirements", { do: "send", ...WISH })).status, 404, "staff without this project see nothing");
    assert.equal(states(), before);
  });
  test("a status in the payload of a client counts for nothing", async () => {
    assert.equal((await act("requirements", { do: "send", ...WISH, status: "approved", action: "admin_approve_stage", unlockNext: true, approved_at: "2026-01-01", snapshot: { paid: true } })).status, 200);
    assert.deepEqual([stage("checklist").status, stage("proposal").status], ["under_review", "locked"]);
    assert.doesNotMatch(JSON.stringify(stage("checklist").snapshot), /approved|unlockNext|"paid"/);
  });
  test("the two payment steps cannot be finished through a step action, by nobody", async () => {
    for (const key of ["initial-invoice", "final-payment"] as const) {
      at(key);
      const before = states(), slug = stepOfKey(key).slug;
      for (const what of ["send", "accept", "confirm", "start", "sign", "paid", "report_utr", "verify_bank_credit", "approve"]) assert.equal((await act(slug, { do: what, status: "verified", utr: "428910398471", name: "Asha" })).status, 404, `${slug}: ${what}`);
      const { founderAct } = require("../../src/lib/projects/founder-actions") as typeof import("../../src/lib/projects/founder-actions");
      assert.equal((await founderAct("ENG-1", { do: "approve", step: key }, "boss@example.com")).ok, false, "also the founder records a payment only with its reference");
      assert.equal(states(), before);
    }
  });
});
