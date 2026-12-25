/** What a client writes in the portal must reach a person: the assigned team member, or the founder when nobody is assigned. */
require.cache[require.resolve("server-only")] = { id: "server-only", filename: "server-only", loaded: true, exports: {} } as unknown as NodeJS.Module;
import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { fakeAdmin, type Tables } from "../fixtures/fake-supabase";
import { founderAlertText, type FounderAlert } from "../../src/lib/notify/founder-alerts";
import { redactChangeRequestForStaff } from "../../src/lib/engagements/redaction";
import { changeRequestAnswerText } from "../../src/lib/client-portal/change-request-answers";

const db: Tables = {};
const failing = new Set<string>();
const alerts: Array<{ alert: FounderAlert; key: string }> = [];
const stub = (path: string, exports: object) => {
  const id = require.resolve(path);
  require.cache[id] = { id, filename: id, loaded: true, exports } as unknown as NodeJS.Module;
};
stub("../../src/lib/supabase/admin", { supabaseAdmin: fakeAdmin(db, { failing }) });
stub("../../src/lib/omnichannel/founder", { notifyFounder: async (alert: FounderAlert, key: string) => void alerts.push({ alert, key }) });
stub("../../src/lib/staff/messages", { notifyStaffOfClientMessage: async () => undefined });

stub("../../src/lib/auth/client-auth", { getVerifiedClientUser: async () => ({ user: { id: "u1" }, email: "asha@example.com" }) });
// Like the Super Admin: every project may be opened.
stub("../../src/lib/auth/client-identity", { assertClientEngagementAccess: async () => true });

describe("requests from the client portal", () => {
  beforeEach(() => {
    alerts.length = 0;
    failing.clear();
    for (const table of Object.keys(db)) delete db[table];
    Object.assign(db, {
      client_change_requests: [], client_notifications: [], project_triage_queue: [], staff_client_assignments: [],
      conversation_threads: [], conversation_messages: [],
      client_engagements: [{ id: "e1", engagement_ref: "LIT-ENG-1", contact_email: "asha@example.com", updated_at: "2026-12-01" }],
    });
  });
  const request = { clientEmail: "Asha@example.com", engagementRef: "LIT-ENG-1", title: "Add a report page", category: "scope_expansion" as const, description: "A monthly report." };

  it("a change request is saved, confirmed to the client and sent to the founder", async () => {
    const { createChangeRequest } = await import("../../src/lib/client-portal/v4-actions");
    const result = await createChangeRequest(request);
    assert.equal(result.ok, true);
    assert.equal(db.client_change_requests[0].client_email, "asha@example.com");
    assert.equal(db.client_notifications.length, 1);
    assert.equal(alerts.length, 1);
    const text = founderAlertText(alerts[0].alert);
    for (const part of [result.rfcRef!, "LIT-ENG-1", "Add a report page", "Admin → Engagements"]) assert.ok(text.includes(part), text);
  });

  it("a wrong project number is refused for everybody, and an empty one is allowed", async () => {
    const { POST } = await import("../../src/app/api/client/change-requests/route");
    const { NextRequest } = await import("next/server");
    const send = async (engagementRef: string) => (await POST(new NextRequest("https://lit.test/api/client/change-requests", { method: "POST", body: JSON.stringify({ ...request, engagementRef }) }))).status;
    assert.equal(await send("LIT-NOT-A-PROJECT"), 400);
    assert.equal(db.client_change_requests.length, 0);
    assert.deepEqual([await send(""), await send("LIT-ENG-1")], [200, 200]);
    assert.deepEqual(db.client_change_requests.map((row) => row.engagement_ref), ["GENERAL", "LIT-ENG-1"]);
    // The same request for the same project waits for an answer already.
    assert.equal(await send("LIT-ENG-1"), 409);
    assert.equal(db.client_change_requests.length, 2);
  });

  it("a request that was not saved is never confirmed", async () => {
    const { createChangeRequest } = await import("../../src/lib/client-portal/v4-actions");
    failing.add("client_change_requests");
    const result = await createChangeRequest(request);
    assert.equal(result.ok, false);
    assert.equal(alerts.length + db.client_notifications.length, 0);
  });

  it("a client message reaches the founder when nobody is assigned", async () => {
    const { postClientMessage } = await import("../../src/lib/client-portal/messages");
    await postClientMessage("asha@example.com", "When is the next review?");
    assert.equal(alerts.length, 1);
    assert.match(founderAlertText(alerts[0].alert), /When is the next review\?[\s\S]*Admin → Messages/);
  });

  it("a message is refused when its conversation could not be opened", async () => {
    const { postClientMessage } = await import("../../src/lib/client-portal/messages");
    failing.add("conversation_threads");
    await assert.rejects(postClientMessage("asha@example.com", "Hello"));
    assert.equal(db.conversation_messages.length, 0);
  });

  it("staff never see the price of a change request", () => {
    const row = redactChangeRequestForStaff({ estimatedCostInr: 25_000, estimated_cost_inr: 25_000, title: "x" }, false);
    assert.deepEqual([row.estimatedCostInr, row.estimated_cost_inr, row.title], [null, null, "x"]);
  });

  it("the answer names the price, the time and the note", () => {
    assert.equal(
      changeRequestAnswerText({ title: "Add a report page", status: "quoted", cost: 25_000, days: 1, note: "Includes export." }).split("\n").slice(2).join(" | "),
      "Price: ₹25,000.00 | Time: 1 working day | Includes export.",
    );
  });
});

describe("alerts to the founder", () => {
  it("name the sender, the subject and the page where it is answered", () => {
    const places = { message: "Messages", change_request: "Engagements", correction: "Engagements", problem: "Support", beta: "Beta Requests" } as const;
    for (const [request, place] of Object.entries(places) as [keyof typeof places, string][]) {
      const text = founderAlertText({ kind: "client_request", request, client: "asha@example.com", summary: "Short text", reference: "REF-1" });
      for (const part of ["REF-1", "asha@example.com", "Short text", `Admin → ${place}.`]) assert.ok(text.includes(part), text);
    }
  });
});

describe("notices after the answer", () => {
  it("are still delivered when one of them fails, and never break the page", async () => {
    const { inBackground } = await import("../../src/lib/ops/background");
    const done: string[] = [];
    inBackground(async () => { throw new Error("mail server away"); });
    inBackground(async () => void done.push("second"));
    await new Promise((resolve) => setTimeout(resolve, 10));
    assert.deepEqual(done, ["second"]);
  });

  it("no server route starts a notice without keeping the server awake", () => {
    const { readdirSync, readFileSync, statSync } = require("node:fs") as typeof import("node:fs");
    const files = (dir: string): string[] => readdirSync(dir).flatMap((name) => (statSync(`${dir}/${name}`).isDirectory() ? files(`${dir}/${name}`) : [`${dir}/${name}`]));
    const loose = files("src/app").filter((file) => /(route|actions)\.ts$/.test(file) && /^\s*void (notify|dispatch|send|record)\w*\(/m.test(readFileSync(file, "utf8")));
    assert.deepEqual(loose, []);
  });
});

describe("dates on the pages", () => {
  it("are always written in Indian time, never in the time and style of the server", () => {
    const { readdirSync, readFileSync, statSync } = require("node:fs") as typeof import("node:fs");
    const files = (dir: string): string[] => readdirSync(dir).flatMap((name) => (statSync(`${dir}/${name}`).isDirectory() ? files(`${dir}/${name}`) : [`${dir}/${name}`]));
    const plain = files("src/app").filter((file) => /\.tsx$/.test(file) && /new Date\([^\n]*\)\.toLocale(?:Date|Time)?String\(\)/.test(readFileSync(file, "utf8")));
    assert.deepEqual(plain, []);
  });
});
