/** What the founder does in Admin reaches the client, and nobody else can do it. */
import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { fakeAdmin, type Tables } from "../fixtures/fake-supabase";

const stub = (path: string, exports: Record<string, unknown>) => { const id = require.resolve(path); require.cache[id] = { id, filename: id, loaded: true, exports } as unknown as NodeJS.Module; };
stub("server-only", {});

const db: Tables = {};
const mails: { to: string; subject: string; react?: { props?: Record<string, unknown> } }[] = [];
const orders: string[][] = [], failing = new Set<string>();
let signedIn = true;
stub("next/cache", { revalidatePath: () => undefined });
stub("../../src/lib/supabase/admin", { supabaseAdmin: fakeAdmin(db, { failing }), isAdminClientConfigured: () => true });
stub("../../src/lib/email/send-email", { sendEmail: async (m: (typeof mails)[number]) => { mails.push(m); return { success: true, message: "ok" }; } });
stub("../../src/lib/staff/notifications", { notifyAssignedStaffForEngagement: async () => undefined });
stub("../../src/lib/admin/audit", { recordAdminAction: async () => undefined });
stub("../../src/lib/auth/session", {
  requireCapabilityAction: async () => { if (!signedIn) throw new Error("Forbidden"); return { userId: "u1", email: "founder@example.org", role: "super_admin" }; },
  getStaffSession: async () => null,
});
const real = require("../../src/lib/projects/founder-actions") as typeof import("../../src/lib/projects/founder-actions");
stub("../../src/lib/projects/founder-actions", { ...real, founderAct: async (ref: string, act: { do: string }, by: string) => { orders.push([ref, act.do, by]); return { ok: true, text: "Done." }; } });
stub("../../src/lib/auth/client-auth", { getVerifiedClientUser: async () => null });

const ID = "33333333-3333-4333-8333-333333333333";
const rows = (table: string) => db[table] ?? [];
const stage = (key: string, status: string) => ({ id: `s-${key}`, engagement_id: ID, stage_key: key, ordinal: 1, status, snapshot: {} });

beforeEach(() => {
  signedIn = true;
  mails.length = 0;
  orders.length = 0;
  for (const table of Object.keys(db)) delete db[table];
  db.client_engagements = [{ id: ID, engagement_ref: "ENG-1", client_id: null, company_name: "Asha Stores", contact_name: "Asha", contact_email: "asha@example.com", project_title: "Website", current_stage: "checklist", status: "active", metadata: {} }];
  db.engagement_stages = [stage("proposal", "locked"), stage("development", "available"), stage("handover", "locked")];
});

describe("the orders of the project page", () => {
  const actions = () => require("../../src/app/admin/projects/actions") as typeof import("../../src/app/admin/projects/actions");
  it("only the founder can give one", async () => {
    signedIn = false;
    await assert.rejects(actions().actOnProject("ENG-1", { do: "finish" }), /Forbidden/);
    await assert.rejects(actions().createProject({ name: "Asha", business: "", email: "asha@example.com", phone: "", kind: "website", wish: "" }), /Forbidden/);
    await assert.rejects(actions().answerProjectCorrection("r-1", "done", "We changed it."), /Forbidden/);
    assert.equal(orders.length, 0);
  });
  it("a good order goes on with his address, a wrong one stops with a sentence", async () => {
    assert.equal((await actions().actOnProject("ENG-1", { do: "message", text: "Hello" })).ok, true);
    assert.deepEqual(orders, [["ENG-1", "message", "founder@example.org"]]);
    const wrong = await actions().actOnProject("ENG-1", { do: "changePrice", paise: 10.5, reason: "two more pages" });
    assert.equal(wrong.ok, false);
    assert.equal((await actions().createProject({ name: "Asha", business: "", email: "no address", phone: "", kind: "website", wish: "" })).ok, false);
    assert.equal(orders.length, 1);
  });
});

describe("a corrected email address", () => {
  const save = (email: string, name = "Asha") => (require("../../src/app/admin/projects/actions") as typeof import("../../src/app/admin/projects/actions")).saveProjectContact(ID, { business: "Asha Stores", name, phone: "", email });
  it("moves the project to the client of the new address", async () => {
    db.clients = [{ id: "old", contact_email: "asha@example.com" }];
    rows("client_engagements")[0].client_id = "old";
    assert.equal((await save("Asha@Newshop.com")).ok, true);
    const e = rows("client_engagements")[0];
    assert.equal(e.contact_email, "asha@newshop.com");
    assert.notEqual(e.client_id, "old");
    assert.equal(rows("clients").find((c) => c.id === e.client_id)?.contact_email, "asha@newshop.com");
    const count = rows("clients").length;
    assert.equal((await save("asha@newshop.com")).ok, true);
    assert.equal(rows("clients").length, count, "the same correction twice makes no second client");
  });
  it("cuts the old client off even when the new record cannot be made", async () => {
    db.clients = [{ id: "old", contact_email: "asha@example.com" }];
    rows("client_engagements")[0].client_id = "old";
    failing.add("clients:insert");
    try { assert.equal((await save("asha@newshop.com")).ok, false); } finally { failing.clear(); }
    assert.equal(rows("client_engagements")[0].client_id, null);
    assert.equal((await save("asha@newshop.com")).ok, true);
    assert.ok(rows("client_engagements")[0].client_id);
  });
  it("a corrected name keeps the client, a wrong address is refused, and only the founder can do it", async () => {
    db.clients = [{ id: "old", contact_email: "asha@example.com" }];
    rows("client_engagements")[0].client_id = "old";
    assert.equal((await save("asha@example.com", "Asha Rao")).ok, true);
    assert.deepEqual([rows("client_engagements")[0].contact_name, rows("client_engagements")[0].client_id], ["Asha Rao", "old"]);
    assert.equal((await save("no address")).ok, false);
    signedIn = false;
    await assert.rejects(save("thief@example.com"), /Forbidden/);
    assert.equal(rows("client_engagements")[0].contact_email, "asha@example.com");
  });
});
