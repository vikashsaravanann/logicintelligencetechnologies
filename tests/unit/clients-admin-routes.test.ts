/** What the founder does in Admin reaches the client, and nobody else can do it. */
import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { fakeAdmin, type Tables } from "../fixtures/fake-supabase";

const stub = (path: string, exports: Record<string, unknown>) => { const id = require.resolve(path); require.cache[id] = { id, filename: id, loaded: true, exports } as unknown as NodeJS.Module; };
stub("server-only", {});

const db: Tables = {};
const mails: { to: string; subject: string; react?: { props?: Record<string, unknown> } }[] = [];
let signedIn = true;
stub("../../src/lib/supabase/admin", { supabaseAdmin: fakeAdmin(db), isAdminClientConfigured: () => true });
stub("../../src/lib/email/send-email", { sendEmail: async (m: (typeof mails)[number]) => { mails.push(m); return { success: true, message: "ok" }; } });
stub("../../src/lib/staff/notifications", { notifyAssignedStaffForEngagement: async () => undefined });
stub("../../src/lib/admin/audit", { recordAdminAction: async () => undefined });
stub("../../src/lib/auth/session", {
  requireCapabilityApi: async () => (signedIn ? { ok: true, session: { userId: "u1", email: "founder@example.org", role: "super_admin" } } : { ok: false, status: 401, message: "Sign in." }),
  getStaffSession: async () => null,
});
stub("../../src/lib/auth/client-auth", { getVerifiedClientUser: async () => null });

const { NextRequest } = require("next/server") as typeof import("next/server");
const ID = "33333333-3333-4333-8333-333333333333";
const call = async (route: string, body: unknown, method: "POST" | "PATCH" = "POST") => {
  const handler = (require(`../../src/app/api/${route}/route`) as Record<string, (req: unknown) => Promise<Response>>)[method];
  return handler(new NextRequest("https://lit.test/api", { method, body: JSON.stringify(body) }));
};
const rows = (table: string) => db[table] ?? [];
const toClient = () => mails.filter((m) => m.to === "asha@example.com");
const stage = (key: string, status: string) => ({ id: `s-${key}`, engagement_id: ID, stage_key: key, ordinal: 1, status, snapshot: {} });

beforeEach(() => {
  signedIn = true;
  mails.length = 0;
  for (const table of Object.keys(db)) delete db[table];
  db.client_engagements = [{ id: ID, engagement_ref: "ENG-1", client_id: null, company_name: "Asha Stores", contact_name: "Asha", contact_email: "asha@example.com", project_title: "Website", current_stage: "discovery", status: "active", metadata: {} }];
  db.engagement_stages = [stage("proposal", "locked"), stage("development", "available"), stage("handover", "locked")];
});

describe("releasing the proposal", () => {
  const release = (releaseToClient = true) => call("admin/engagements/proposal", { engagementRef: "ENG-1", subtotal: 50000, releaseToClient, proposalData: {} });
  it("tells the client once, and not for a draft or a small edit", async () => {
    assert.equal((await release(false)).status, 200);
    assert.equal(toClient().length, 0);
    await release();
    await release();
    assert.equal(toClient().length, 1);
    assert.equal(rows("client_notifications").length, 1);
  });
  it("tells him again when he had asked for changes", async () => {
    await release();
    Object.assign(rows("engagement_stages")[0], { status: "under_review", snapshot: { last_action: "request_revision" } });
    await release();
    assert.equal(toClient().length, 2);
  });
});

describe("publishing the content of a step", () => {
  const publish = (stageKey: string, note: string) => call("admin/engagements/stage-content", { engagementRef: "ENG-1", stageKey, content: { summary: note, link: "", rows: [{ title: "Home page", status: stageKey === "handover" ? "Ready" : "In progress" }] } });
  it("tells the client the first time only, and only for a step that is open", async () => {
    assert.equal((await publish("handover", "Ready soon")).status, 200);
    assert.equal(toClient().length, 0);
    assert.equal((await publish("development", "First build")).status, 200);
    await publish("development", "First build, one word changed");
    assert.equal(toClient().length, 1);
    Object.assign(rows("engagement_stages")[1], { status: "changes_requested", snapshot: { ...(rows("engagement_stages")[1].snapshot as object), last_updated_at: new Date(Date.now() + 1000).toISOString() } });
    await publish("development", "Changed as you asked");
    assert.equal(toClient().length, 2);
  });
});

describe("a message from the founder", () => {
  const send = () => call("admin/engagements/notifications", { engagementRef: "ENG-1", clientEmail: "asha@example.com", title: "Update", message: "The build is ready." });
  it("needs a signed-in founder", async () => {
    signedIn = false;
    assert.equal((await send()).status, 401);
    assert.equal(mails.length + rows("client_notifications").length, 0);
  });
  it("links the client to his project page", async () => {
    assert.equal((await send()).status, 200);
    const props = mails[0].react!.props!;
    assert.match(String(props.actionUrl), /\/engagement\/ENG-1$/);
    assert.equal(props.actionLabel, "Open my project");
    assert.doesNotMatch(JSON.stringify(props), /Admin/);
    assert.equal(rows("client_notifications")[0].action_url, "/engagement/ENG-1");
  });
});

describe("a corrected email address", () => {
  it("moves the project to the client of the new address", async () => {
    db.clients = [{ id: "old", contact_email: "asha@example.com" }];
    rows("client_engagements")[0].client_id = "old";
    db.client_identity_change_requests = [{ id: "r1", engagement_id: ID, target_field: "contact_email", proposed_value: "Asha@Newshop.com", status: "pending" }];
    assert.equal((await call("engagements/identity-correction", { requestId: "r1", status: "approved" }, "PATCH")).status, 200);
    const e = rows("client_engagements")[0];
    assert.equal(e.contact_email, "asha@newshop.com");
    assert.notEqual(e.client_id, "old");
    assert.equal(rows("clients").find((c) => c.id === e.client_id)?.contact_email, "asha@newshop.com");
  });
});
