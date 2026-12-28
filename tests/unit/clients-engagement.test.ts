/** An engagement makes its client by itself, keeps one client per email, and tells both sides about every step. */
import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { fakeAdmin, type Tables } from "../fixtures/fake-supabase";

require.cache[require.resolve("server-only")] = { id: "server-only", filename: "server-only", loaded: true, exports: {} } as unknown as NodeJS.Module;

const db: Tables = {};
const failing = new Set<string>();
const mails: { to: string; subject: string; templateKey?: string; eventType?: string }[] = [];
const stub = (path: string, exports: Record<string, unknown>) => { const id = require.resolve(path); require.cache[id] = { id, filename: id, loaded: true, exports } as unknown as NodeJS.Module; };

/** Like the live database: a trigger creates the nine steps, and a step can be there only once. */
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
const ORDERED = ["checklist", "proposal", "sow", "initial-invoice", "onboarding", "development", "delivery-acceptance", "final-payment", "handover"];

stub("../../src/lib/supabase/admin", { supabaseAdmin: admin(), isAdminClientConfigured: () => true });
stub("../../src/lib/email/send-email", { sendEmail: async (m: (typeof mails)[number]) => { mails.push(m); return { success: true, message: "ok" }; } });
stub("../../src/lib/staff/notifications", { notifyAssignedStaffForEngagement: async () => undefined });

const load = () => require("../../src/lib/engagements/db") as typeof import("../../src/lib/engagements/db");
const failures: string[] = [];
process.env.PROJECT_LINK_SECRET = "only-for-this-test-and-nothing-else";
stub("../../src/lib/ops/failure", { recordFailure: async (area: string, error: unknown) => { failures.push(`${area}: ${error}`); } });
const alerts: string[] = [];
stub("../../src/lib/omnichannel/founder", { notifyFounder: async (a: { title: string }) => { alerts.push(a.title); } });
const make = (email: string, more: Record<string, unknown> = {}) => load().createEngagement({ companyName: "Asha Stores", contactName: "Asha", contactEmail: email, ...more });
const rows = (table: string) => db[table] ?? [];

describe("an engagement and its client", () => {
  beforeEach(() => {
    failing.clear();
    mails.length = failures.length = alerts.length = 0;
    for (const table of Object.keys(db)) delete db[table];
  });

  it("is created although the database makes the steps by itself", async () => {
    const made = await make("asha@example.com");
    assert.equal(made.error, undefined);
    assert.equal(made.success, true);
    assert.equal(rows("engagement_stages").length, 9);
    assert.deepEqual(rows("engagement_stages").map((s) => s.title), ["Requirements", "Quotation", "Agreement", "Advance payment", "Onboarding", "Development", "Delivery and acceptance", "Final payment", "Handover and support"]);
    assert.deepEqual(rows("engagement_stages").map((s) => s.status), ["available", ...Array(8).fill("locked")]);
  });

  it("makes the client, and only one for an email address in any spelling", async () => {
    const first = await make("Asha@Example.com");
    const second = await make(" asha@example.COM ");
    assert.equal(rows("clients").length, 1);
    assert.equal(rows("clients")[0].contact_email, "asha@example.com");
    assert.equal(first.engagement?.client_id, rows("clients")[0].id);
    assert.equal(second.engagement?.client_id, rows("clients")[0].id);
    assert.equal(rows("client_engagements")[1].client_id, rows("clients")[0].id);
    assert.deepEqual(failures, []);
  });

  it("says so when the client cannot be linked", async () => {
    failing.add("clients:insert");
    const made = await make("asha@example.com");
    assert.equal(made.success, true);
    assert.equal(made.engagement?.client_id ?? null, null);
    assert.match(failures[0], /client record of a project: .*Clients/);
  });

  const open = async () => {
    const { openProject } = require("../../src/lib/projects/open") as typeof import("../../src/lib/projects/open");
    const made = await openProject({ name: "Asha", business: "Asha Stores", email: "asha@example.com", kind: "website", source: "form" });
    assert.ok(made.ok, JSON.stringify(made) + failures);
    return made;
  };
  const toClient = () => mails.filter((m) => m.to === "asha@example.com").length;

  it("tells the client in the workspace and by email, and the founder once", async () => {
    await make("asha@example.com");
    assert.equal(rows("client_notifications").length + mails.length, 0, "the record alone tells nobody");
    const made = await open();
    assert.deepEqual([rows("client_notifications").length, toClient(), alerts.length], [1, 1, 1]);
    assert.equal(rows("client_notifications")[0].client_email, "asha@example.com");
    assert.equal(rows("client_notifications")[0].action_url, `/client/projects/${made.ref}/requirements`);
  });

  it("tells the client once when a step is sent back, opened again, approved or closed", async () => {
    const { ref } = await open();
    const { founderAct } = require("../../src/lib/projects/founder-actions") as typeof import("../../src/lib/projects/founder-actions");
    const step = (key: string) => rows("engagement_stages").find((s) => s.stage_key === key)!;
    const told = async (act: Parameters<typeof founderAct>[1], words: RegExp) => {
      db.client_notifications = [];
      mails.length = 0;
      const done = await founderAct(ref, act, "founder@example.org");
      assert.equal(done.ok, true, done.text + failures);
      assert.deepEqual([rows("client_notifications").length, toClient()], [1, 1], act.do);
      assert.match(String(rows("client_notifications")[0].title), words);
    };
    await told({ do: "askChange", text: "How many pages?" }, /^Please change something: Requirements/);
    for (const key of ["checklist", "proposal"]) step(key).status = "approved";
    Object.assign(step("sow"), { status: "under_review", snapshot: { signedAt: "2026-12-27T10:00:00Z", signerName: "Asha" } });
    await told({ do: "approve", step: "sow" }, /agreement is confirmed/);
    assert.equal(step("initial-invoice").status, "available");
    for (const key of ORDERED.slice(3, 8)) step(key).status = "approved";
    await told({ do: "reopen", step: "development" }, /^Open again: Development/);
    assert.deepEqual([step("development").status, step("delivery-acceptance").status, step("final-payment").status], ["in_progress", "locked", "approved"]);
    await told({ do: "ready" }, /ready for you/);
    step("delivery-acceptance").status = "approved";
    step("handover").status = "available";
    await told({ do: "finish" }, /complete/i);
    assert.equal(rows("client_engagements").at(-1)!.status, "completed");
  });

  it("calls a payment a payment, and never takes one by a word", async () => {
    const { ref, id } = await open();
    const { founderAct } = require("../../src/lib/projects/founder-actions") as typeof import("../../src/lib/projects/founder-actions");
    for (const step of ["initial-invoice", "final-payment", "delivery-acceptance", "checklist", "proposal"] as const) assert.equal((await founderAct(ref, { do: "approve", step }, "b")).ok, false, step);
    for (const step of ["proposal", "sow", "initial-invoice", "final-payment"] as const) assert.equal((await founderAct(ref, { do: "reopen", step }, "b")).ok, false, step);
    const row = rows("client_engagements")[0] as any;
    row.metadata = { ...row.metadata, contract_subtotal: 1000 };
    rows("engagement_stages").find((s) => s.engagement_id === id && s.stage_key === "initial-invoice")!.status = "available";
    db.payment_orders = [];
    db.client_notifications = [];
    const { reconcileEngagementStagePayment } = require("../../src/lib/projects/paid") as typeof import("../../src/lib/projects/paid");
    const paid = await reconcileEngagementStagePayment({ engagementRef: ref, stageKey: "initial-invoice", issuedDocuments: { invoiceNumber: "I", receiptNumber: "R" } });
    assert.ok(paid.success, JSON.stringify(paid) + failures);
    assert.deepEqual([rows("client_notifications")[0].category, rows("client_notifications")[0].title], ["payment", "Payment received"]);
  });

  it("never asks for the requirements once a quotation is accepted", async () => {
    const made = await make("asha@example.com");
    // What accepting a linked quotation writes in the database (accept_quotation_v6).
    for (const s of rows("engagement_stages")) Object.assign(s, s.stage_key === "proposal" ? { status: "completed" } : s.stage_key === "sow" ? { status: "available" } : {});
    const stages = await load().getEngagementStages(made.engagement!.id);
    assert.equal(stages.find((s) => !["locked", "completed", "not_applicable"].includes(s.status))?.stage_key, "sow");
    assert.equal(stages.find((s) => s.stage_key === "checklist")?.status, "not_applicable");
  });
});
