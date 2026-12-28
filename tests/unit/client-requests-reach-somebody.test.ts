/** What a client writes in the portal must reach a person: the assigned team member, or the founder when nobody is assigned. */
require.cache[require.resolve("server-only")] = { id: "server-only", filename: "server-only", loaded: true, exports: {} } as unknown as NodeJS.Module;
import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { fakeAdmin, type Tables } from "../fixtures/fake-supabase";
import { founderAlertText, type FounderAlert } from "../../src/lib/notify/founder-alerts";
import { redactChangeRequestForStaff } from "../../src/lib/engagements/redaction";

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
      client_notifications: [], project_triage_queue: [], staff_client_assignments: [],
      conversation_threads: [], conversation_messages: [],
      client_engagements: [{ id: "e1", engagement_ref: "LIT-ENG-1", contact_email: "asha@example.com", updated_at: "2026-12-01" }],
    });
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

});

describe("alerts to the founder", () => {
  it("name the sender, the subject and the page where it is answered", () => {
    const places = { message: "Messages", change_request: "Projects", correction: "Projects", problem: "Support", beta: "Beta Requests" } as const;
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
