/** An engagement makes its client by itself, keeps one client per email, and tells both sides about every step. */
import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { fakeAdmin, type Tables } from "../fixtures/fake-supabase";

require.cache[require.resolve("server-only")] = { id: "server-only", filename: "server-only", loaded: true, exports: {} } as unknown as NodeJS.Module;

const db: Tables = {};
const failing = new Set<string>();
const mails: { to: string; subject: string; templateKey?: string; eventType?: string }[] = [];
const stub = (path: string, exports: Record<string, unknown>) => { const id = require.resolve(path); require.cache[id] = { id, filename: id, loaded: true, exports } as unknown as NodeJS.Module; };

/** Like the live database: a trigger creates the 13 steps, and a step can be there only once. */
function admin() {
  const fake = fakeAdmin(db, { failing });
  return {
    ...fake,
    from(table: string) {
      const q = fake.from(table);
      if (table === "client_engagements") {
        const insert = q.insert.bind(q);
        q.insert = (row: Record<string, unknown>) => {
          const done = insert(row);
          const single = done.single.bind(done);
          done.single = () => {
            const one = single();
            const then = one.then.bind(one);
            one.then = (ok: (v: any) => unknown, bad: (e: unknown) => unknown) =>
              then((res: any) => {
                for (const key of ORDERED) (db.engagement_stages ??= []).push({ id: `${res.data.id}-${key}`, engagement_id: res.data.id, stage_key: key, status: key === "checklist" ? "available" : "locked" });
                return ok(res);
              }, bad);
            return one;
          };
          return done;
        };
      }
      if (table === "engagement_stages") {
        const same = (a: any, b: any) => a.engagement_id === b.engagement_id && a.stage_key === b.stage_key;
        const insert = q.insert.bind(q);
        q.insert = (rows: any) => {
          const list = Array.isArray(rows) ? rows : [rows];
          if (list.some((r) => (db.engagement_stages ?? []).some((s) => same(s, r)))) return { then: (ok: (v: unknown) => unknown) => Promise.resolve(ok({ data: null, error: { code: "23505", message: "duplicate key value violates unique constraint uq_engagement_stage" } })) };
          return insert(rows);
        };
        q.upsert = (rows: any) => {
          const rest = (Array.isArray(rows) ? rows : [rows]).filter((r) => {
            const found = (db.engagement_stages ?? []).find((s) => same(s, r));
            if (found) Object.assign(found, r);
            return !found;
          });
          return insert(rest);
        };
      }
      return q;
    },
  };
}
const ORDERED = ["checklist", "discovery", "proposal", "acceptance", "sow", "initial-invoice", "onboarding", "technical-spec", "development", "delivery-acceptance", "final-payment", "handover", "support"];

stub("../../src/lib/supabase/admin", { supabaseAdmin: admin(), isAdminClientConfigured: () => true });
stub("../../src/lib/email/send-email", { sendEmail: async (m: (typeof mails)[number]) => { mails.push(m); return { success: true, message: "ok" }; } });
stub("../../src/lib/staff/notifications", { notifyAssignedStaffForEngagement: async () => undefined });

const load = () => require("../../src/lib/engagements/db") as typeof import("../../src/lib/engagements/db");
const make = (email: string, more: Record<string, unknown> = {}) => load().createEngagement({ companyName: "Asha Stores", contactName: "Asha", contactEmail: email, sendEmailImmediately: false, ...more });
const rows = (table: string) => db[table] ?? [];

describe("an engagement and its client", () => {
  beforeEach(() => {
    failing.clear();
    mails.length = 0;
    for (const table of Object.keys(db)) delete db[table];
  });

  it("is created although the database makes the steps by itself", async () => {
    const made = await make("asha@example.com");
    assert.equal(made.error, undefined);
    assert.equal(made.success, true);
    assert.equal(rows("engagement_stages").length, 13);
    assert.equal(rows("engagement_stages")[0].assigned_owner, "Logic Intelligence Technologies Staff");
  });

  it("makes the client, and only one for an email address in any spelling", async () => {
    const first = await make("Asha@Example.com");
    const second = await make(" asha@example.COM ");
    assert.equal(rows("clients").length, 1);
    assert.equal(rows("clients")[0].contact_email, "asha@example.com");
    assert.equal(first.engagement?.client_id, rows("clients")[0].id);
    assert.equal(second.engagement?.client_id, rows("clients")[0].id);
    assert.equal(rows("client_engagements")[1].client_id, rows("clients")[0].id);
    assert.equal(first.linkError, undefined);
  });

  it("says so when the client cannot be linked", async () => {
    failing.add("clients:insert");
    const made = await make("asha@example.com");
    assert.equal(made.success, true);
    assert.equal(made.engagement?.client_id ?? null, null);
    assert.match(made.linkError ?? "", /Clients/);
  });

  it("tells the client in the workspace and the founder by email", async () => {
    await make("asha@example.com");
    assert.equal(rows("client_notifications").length, 1);
    assert.equal(rows("client_notifications")[0].client_email, "asha@example.com");
    assert.equal(mails.filter((m) => m.eventType === "founder-project-step").length, 1);
  });

  it("tells both sides when a step is opened, when changes are asked and when one is approved", async () => {
    const made = await make("asha@example.com");
    const ref = made.engagement!.engagement_ref;
    const admin = async (stageKey: any, status: string) => {
      db.client_notifications = [];
      mails.length = 0;
      const done = await load().submitStageAction({ engagementRef: ref, stageKey, action: "admin_override_status", payload: { status }, actorRole: "admin" });
      assert.equal(done.success, true, done.error);
      return { notice: rows("client_notifications").map((n) => String(n.title)), client: mails.filter((m) => m.to === "asha@example.com").length, founder: mails.filter((m) => m.eventType === "founder-project-step").length };
    };
    for (const [stage, status, words] of [["discovery", "available", /open/i], ["checklist", "changes_requested", /change/i], ["checklist", "approved", /^Done: /]] as const) {
      const told = await admin(stage, status);
      assert.match(told.notice[0] ?? "", words);
      assert.deepEqual([told.notice.length, told.client, told.founder], [1, 1, 1], `${stage} ${status}`);
    }
  });

  it("calls a payment a payment and a handover the end of the project", async () => {
    const made = await make("asha@example.com");
    const ref = made.engagement!.engagement_ref;
    db.client_notifications = [];
    await load().submitStageAction({ engagementRef: ref, stageKey: "handover", action: "admin_override_status", payload: { status: "approved" }, actorRole: "admin" });
    assert.match(String(rows("client_notifications")[0].title), /complete/i);
    assert.equal(rows("client_engagements")[0].status, "completed");
    const { stepNotice } = require("../../src/lib/engagements/announce") as typeof import("../../src/lib/engagements/announce");
    assert.equal(stepNotice("paid", made.engagement!, "initial-invoice", "onboarding").category, "payment");
  });

  it("never asks for the checklist once a quotation is accepted", async () => {
    const made = await make("asha@example.com");
    const id = made.engagement!.id;
    // What accepting a linked quotation writes in the database (accept_quotation_v6).
    for (const s of rows("engagement_stages")) Object.assign(s, s.stage_key === "proposal" || s.stage_key === "acceptance" ? { status: "completed" } : s.stage_key === "sow" ? { status: "available" } : {});
    const stages = await load().getEngagementStages(id);
    const open = stages.find((s) => !["locked", "completed", "not_applicable"].includes(s.status));
    assert.equal(open?.stage_key, "sow");
    assert.deepEqual(["checklist", "discovery"].map((k) => stages.find((s) => s.stage_key === k)?.status), ["not_applicable", "not_applicable"]);
  });

  it("keeps the client's receipt of a submission and adds it to the workspace", async () => {
    const made = await make("asha@example.com");
    db.client_notifications = [];
    mails.length = 0;
    await load().submitStageAction({ engagementRef: made.engagement!.engagement_ref, stageKey: "checklist", action: "submit_checklist", payload: {}, actorRole: "client" });
    assert.equal(rows("client_notifications").length, 1);
    assert.equal(mails.length, 2);
  });
});
