/** Delete, cancel and the bin: who may do it, what is refused, and what the nightly job removes. */
require.cache[require.resolve("server-only")] = { id: "server-only", filename: "server-only", loaded: true, exports: {} } as unknown as NodeJS.Module;
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { beforeEach, describe, it } from "node:test";
import { fakeAdmin, type Tables } from "../fixtures/fake-supabase";
import { BIN_KIND_LIST, cancelSentence, daysLeft, deleteSentence, mayDelete, mustStay, resumeOf, type BinCheck } from "../../src/lib/admin/bin-rules";

const db: Tables = {}, calls: string[] = [], audit: Array<{ action: string; outcome: string }> = [], failures: string[] = [], files: string[] = [];
/** What lies in the private folders, and which folder does not work at the moment. */
const stored: Record<string, string[]> = {};
let storageDown: "list" | "remove" | "half" | null = null;
let session: { userId: string; email: string; role: string } | null = null, check: BinCheck | null, broken = false;
const SAYS: Record<string, string> = { paid: "Money was paid for this. It must be kept by law, so it can only be cancelled.", signed: "There is a signed agreement for this. It must be kept by law, so it can only be cancelled." };
const answer = (name: string, value: unknown) => () => { calls.push(name); return value; };
const stub = (file: string, exports: object) => { const id = require.resolve(file); require.cache[id] = { id, filename: id, loaded: true, exports } as unknown as NodeJS.Module; };
const base = fakeAdmin(db, {});
stub("../../src/lib/supabase/admin", { supabaseAdmin: {
  from: (table: string) => base.from(table),
  rpc: async (name: string) => {
    if (broken) return { data: null, error: { code: "XX000", message: "secret technical detail" } };
    const data = ({ bin_check: () => check, bin_put: answer("bin_put", "bin-1"), bin_cancel: answer("bin_cancel", { ref: "R", title: "T", money: check?.keep === "paid" }), bin_restore: answer("bin_restore", "T"), bin_erase_test: answer("bin_erase_test", { files: ["a.pdf"], projects: [ID, "eng-9"] }) } as Record<string, () => unknown>)[name]();
    return { data, error: null };
  },
  storage: { from: (bucket: string) => ({ 
    list: async (folder: string, o: { limit: number; offset: number }) => (storageDown === "list" ? { data: null, error: { message: "down Ravi.pdf" } } : { data: (stored[folder] ?? []).slice(o.offset, o.offset + o.limit).map((name) => ({ name })), error: null }),
    remove: async (paths: string[]) => {
      if (storageDown === "remove") return { data: null, error: { message: "down Ravi.pdf" } };
      const gone = storageDown === "half" ? paths.slice(1) : paths;
      files.push(...gone.map((p) => `${bucket}/${p}`));
      return { data: gone, error: null };
    },
  }) },
} });
stub("../../src/lib/auth/session", { requireCapabilityApi: async () => (session ? { ok: true, session } : { ok: false, status: 401, message: "Unauthorized" }) });
stub("../../src/lib/admin/audit", { recordAdminAction: async (e: { action: string; outcome: string }) => { audit.push(e); return { ok: true }; } });
stub("../../src/lib/ops/failure", { recordFailure: async (_: string, e: unknown) => void failures.push(e instanceof Error ? e.message : String(e)) });

const ID = "11111111-1111-4111-8111-111111111111";
const post = async (body: object) => {
  const { POST } = await import("../../src/app/api/admin/bin/route");
  const res = await POST(new Request("https://x.test/api/admin/bin", { method: "POST", body: JSON.stringify(body) }));
  return { status: res.status, json: (await res.json()) as { ok: boolean; error?: string; bin?: string | null; money?: boolean } };
};
const state = (keep: BinCheck["keep"], test = true): BinCheck => ({ ref: "R", title: "T", keep, text: keep ? SAYS[keep] ?? "Keep it" : null, test });
const DAY = 86_400_000, NOW = new Date("2026-12-28T20:00:00.000Z");
/** An entry that was deleted some days ago, with the 30 days that the table gives it. */
const entry = (id: string, days: number, rows: object = { quotations: [{ id }] }, kind = "quotation") => ({ id, kind, ref: id, title: id, data: { rows }, deleted_at: new Date(NOW.getTime() - days * DAY).toISOString(), expires_at: new Date(NOW.getTime() - days * DAY + 30 * DAY).toISOString() });

beforeEach(() => {
  session = { userId: "u1", email: "x@example.com", role: "super_admin" };
  check = state(null); broken = false;
  calls.length = audit.length = failures.length = files.length = 0;
  db.admin_bin = [];
  storageDown = null;
  for (const k of Object.keys(stored)) delete stored[k];
});

describe("the API of the bin", () => {
  it("needs a login and the Super Admin", async () => {
    session = null;
    assert.equal((await post({ do: "delete", kind: "invoice", id: ID })).status, 401);
    for (const role of ["admin", "operations", "support", "developer", "viewer"]) {
      session = { userId: "u2", email: "y@example.com", role };
      assert.equal((await post({ do: "delete", kind: "invoice", id: ID })).status, 403, role);
    }
    assert.deepEqual(calls, []);
  });
  it("refuses unknown kinds, ids and actions", async () => {
    for (const body of [{ do: "delete", kind: "users", id: ID }, { do: "delete", kind: "invoice", id: "1; drop" }, { do: "empty", kind: "invoice", id: ID }, { do: "restore", kind: "lead", id: "own-1" }, {}]) assert.equal((await post(body)).status, 400);
    assert.deepEqual(calls, []);
  });
  it("puts an unpaid thing into the bin and brings it back", async () => {
    assert.deepEqual((await post({ do: "delete", kind: "quotation", id: ID })).json.bin, "bin-1");
    assert.equal((await post({ do: "restore", kind: "quotation", id: ID })).status, 200);
    assert.deepEqual(calls, ["bin_put", "bin_restore"]);
    assert.deepEqual(audit.map((a) => `${a.action} ${a.outcome}`), ["bin.delete succeeded", "bin.restore succeeded"]);
  });
  it("a paid invoice cannot be deleted, only cancelled", async () => {
    check = state("paid");
    const r = await post({ do: "delete", kind: "invoice", id: ID });
    assert.equal(r.status, 409);
    assert.equal(r.json.error, SAYS.paid);
    assert.deepEqual(calls, [], "the database was not even asked to delete");
    assert.equal(audit[0].outcome, "denied");
    assert.equal((await post({ do: "cancel", kind: "invoice", id: ID })).json.money, true);
    assert.deepEqual(calls, ["bin_cancel"]);
  });
  it("a signed project cannot be deleted", async () => {
    check = state("signed");
    assert.equal((await post({ do: "delete", kind: "project", id: ID })).status, 409);
    assert.deepEqual(calls, []);
  });
  it("a test goes completely, but only where the mark allows it", async () => {
    check = state("paid", false);
    assert.equal((await post({ do: "delete", kind: "client", id: ID, test: true })).status, 409);
    assert.deepEqual(calls, []);
    // Paid, invoiced and signed records must be kept, so the tick for tests does not reach them
    // either, however they are marked. They can only be cancelled.
    check = state("paid", true);
    assert.equal((await post({ do: "delete", kind: "project", id: ID, test: true })).status, 409);
    assert.deepEqual(calls, []);
    check = state("signed", true);
    assert.equal((await post({ do: "delete", kind: "project", id: ID, test: true })).status, 409);
    assert.deepEqual(calls, []);
    // Only something that never carried money goes away completely.
    check = state(null, true);
    stored[ID] = ["logo.png"]; stored["eng-9"] = ["plan.pdf"];
    assert.equal((await post({ do: "delete", kind: "project", id: ID, test: true })).json.bin, null);
    assert.deepEqual(calls, ["bin_erase_test"]);
    assert.deepEqual(files, ["lit-documents/a.pdf", `project-files/${ID}/logo.png`, "project-files/eng-9/plan.pdf"], "also the files of every project of a test client");
    assert.equal(audit.at(-1)!.action, "bin.delete_test");
  });
  it("says how many files of a test are still there", async () => {
    storageDown = "remove"; stored[ID] = ["Ravi.pdf", "b.png"];
    const r = await post({ do: "delete", kind: "project", id: ID, test: true });
    assert.equal((r.json as { filesLeft?: number }).filesLeft, 3, "two of the project and the invoice");
    assert.equal(failures.length, 2);
    assert.ok(!failures.join().includes("Ravi"));
  });
  it("deletes nothing without a clear answer, and shows no technical text", async () => {
    check = null;
    assert.equal((await post({ do: "delete", kind: "invoice", id: ID })).status, 503);
    broken = true;
    const r = await post({ do: "delete", kind: "invoice", id: ID });
    assert.equal(r.status, 503);
    assert.ok(!r.json.error!.includes("secret"));
    assert.deepEqual(calls, []);
  });
  it("never removes a paid thing from the bin", async () => {
    db.admin_bin = [{ ...entry(ID, 2, { invoices: [{ id: "i", status: "Paid" }] }, "invoice") }];
    assert.equal((await post({ do: "forever", kind: "invoice", id: ID })).status, 409);
    assert.equal(db.admin_bin.length, 1);
  });
});

describe("the nightly job", () => {
  const run = async () => (await import("../../src/lib/admin/bin")).emptyOldBin(NOW);
  it("removes what is older than 30 days and leaves 29 days alone", async () => {
    db.admin_bin = [entry("old", 31), entry("young", 29), entry("today", 0)];
    assert.equal(await run(), "1 older than 30 days, 1 removed, 0 kept");
    assert.deepEqual(db.admin_bin.map((r) => r.id), ["young", "today"]);
  });
  it("keeps paid, invoiced and signed entries, and writes down only numbers", async () => {
    db.admin_bin = [entry("a", 40, { invoices: [{ status: "Paid", client_name: "Ravi" }] }, "invoice"), entry("b", 40, { payment_orders: [{ paid_at: "2026-11-01" }] }), entry("c", 40, { bookings: [{}], financial_documents: [{ doc_type: "receipt" }] }), entry("d", 40, { digital_agreements: [{ status: "signed" }] }), entry("e", 40)];
    assert.equal(await run(), "5 older than 30 days, 1 removed, 4 kept");
    assert.deepEqual(db.admin_bin.map((r) => r.id), ["a", "b", "c", "d"]);
    assert.equal(failures.length, 1);
    assert.ok(!failures[0].includes("Ravi"));
  });
  it("removes the résumé of an application with it", async () => {
    db.admin_bin = [entry("cv", 31, { contact_leads: [{ message: "Role\nRESUME_PATH: resumes/1.pdf" }] }, "enquiry")];
    await run();
    assert.deepEqual(files, ["careers-resumes/resumes/1.pdf"]);
  });
  it("removes the files of a project with it", async () => {
    stored["eng-1"] = Array.from({ length: 1203 }, (_, i) => `${i}.png`); stored["eng-2"] = ["keep.png"];
    db.admin_bin = [entry("p", 31, { client_engagements: [{ id: "eng-1" }] }, "project"), entry("q", 5, { client_engagements: [{ id: "eng-2" }] }, "project")];
    await run();
    assert.equal(files.length, 1203);
    assert.ok(files.every((f) => f.startsWith("project-files/eng-1/")));
    assert.deepEqual(db.admin_bin.map((r) => r.id), ["q"]);
  });
  it("keeps the entry and says so when a file cannot be removed", async () => {
    for (const down of ["list", "remove", "half"] as const) {
      storageDown = down; failures.length = 0; stored["eng-1"] = ["Ravi.pdf", "b.png"];
      db.admin_bin = [entry("p", 31, { client_engagements: [{ id: "eng-1" }] }, "project"), entry("other", 31)];
      assert.equal(await run(), "2 older than 30 days, 1 removed, 0 kept, 1 wait because of their files", down);
      assert.deepEqual(db.admin_bin.map((r) => r.id), ["p"]);
      assert.equal(failures.length, 1);
      assert.ok(!failures[0].includes("Ravi"), "never a file name");
    }
    storageDown = null;
    assert.equal(await run(), "1 older than 30 days, 1 removed, 0 kept", "the next night it works");
  });
  it("picks up a row of 30 days and not a row of 29 days", async () => {
    db.admin_bin = [entry("thirty", 30 + 1 / 1440), entry("twentynine", 29)];
    await run();
    assert.deepEqual(db.admin_bin.map((r) => r.id), ["twentynine"]);
  });
  it("stands in the job list", () => {
    assert.match(fs.readFileSync("src/lib/ops/job-list.ts", "utf8"), /name: "old-bin", everyMinutes: DAY, run: \(\) => emptyOldBin\(\)/);
  });
});

describe("rules and words", () => {
  it("counts the days that are left", () => {
    assert.equal(daysLeft(entry("x", 29).expires_at, NOW), 1);
    assert.equal(daysLeft(entry("x", 31).expires_at, NOW), 0);
  });
  it("decides about deleting", () => {
    assert.equal(mayDelete(state(null), false).ok, true);
    for (const keep of ["paid", "invoice", "signed", "open"] as const) assert.equal(mayDelete(state(keep), false).ok, false);
    assert.equal(mustStay(undefined), true, "what cannot be read stays");
    assert.equal(mustStay({ quotations: [{ status: "draft" }] }), false);
    assert.equal(resumeOf("RESUME_PATH: resumes/../x.pdf"), null);
  });
  it("uses simple words", () => {
    for (const kind of BIN_KIND_LIST) for (const text of [deleteSentence(kind), cancelSentence(kind, "paid")]) assert.doesNotMatch(text, /—|–|\bfree\b|cashfree|undefined/i);
    assert.match(cancelSentence("invoice", "paid"), /Admin › Payments/);
  });
});

describe("the database file", () => {
  const sql = fs.readFileSync("supabase/migrations/20261228030000_admin_bin.sql", "utf8");
  const root = sql.slice(sql.indexOf("function public.bin_root"), sql.indexOf("function public.bin_parts"));
  it("knows every kind", () => {
    for (const kind of BIN_KIND_LIST) { assert.ok(root.includes(`when '${kind}' then`), kind); assert.ok(sql.split("check (kind in (")[1].split("))")[0].includes(`'${kind}'`), kind); }
  });
  it("knows every kind that a page uses", () => {
    const walk = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : e.name.endsWith(".tsx") ? [path.join(dir, e.name)] : []));
    const used = new Set(walk("src/app/admin").flatMap((f) => [...fs.readFileSync(f, "utf8").matchAll(/<DeleteButton kind="(\w+)"/g)].map((m) => m[1])));
    for (const kind of ["booking", "proposal", "checklist", "client", "payment_order", "invoice", "enquiry", "order", "lead", "quotation"]) assert.ok(used.has(kind), kind);
    for (const kind of used) assert.ok((BIN_KIND_LIST as string[]).includes(kind), kind);
  });
  it("asks before it deletes, and is closed for the browser", () => {
    const put = sql.slice(sql.indexOf("function public.bin_put"), sql.indexOf("function public.bin_restore"));
    assert.ok(put.indexOf("if why is not null then raise") > 0 && put.indexOf("if why is not null then raise") < put.indexOf("bin_remove"));
    assert.match(sql, /p_kind = 'invoice' then\s+if me ->> 'status' = 'Paid' or me ->> 'paid_at' is not null then return 'paid'/);
    assert.match(sql, /enable row level security/);
    assert.doesNotMatch(sql, /grant (all|insert|update|delete|execute)[^;]* to (anon|authenticated)/);
  });
});
