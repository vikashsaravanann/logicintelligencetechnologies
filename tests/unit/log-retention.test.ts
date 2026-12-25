/** Technical logs are deleted after 90 days, as the Data Retention page promises. Everything else stays. */
require.cache[require.resolve("server-only")] = { id: "server-only", filename: "server-only", loaded: true, exports: {} } as unknown as NodeJS.Module;
import assert from "node:assert/strict";
import { test } from "node:test";
import { fakeAdmin, type Tables } from "../fixtures/fake-supabase";

const db: Tables = {};
const failing = new Set<string>();
const id = require.resolve("../../src/lib/supabase/admin");
require.cache[id] = { id, filename: id, loaded: true, exports: { supabaseAdmin: fakeAdmin(db, { failing }) } } as unknown as NodeJS.Module;
/* eslint-disable-next-line @typescript-eslint/no-require-imports */
const { deleteOldLogs, TECHNICAL_LOGS } = require("../../src/lib/ops/retention") as typeof import("../../src/lib/ops/retention");

const now = new Date("2027-04-01T00:00:00Z");
const age = (days: number) => new Date(now.getTime() - days * 86_400_000).toISOString();

test("only entries older than 90 days are deleted, and only technical logs", async () => {
  for (const [table, column] of Object.entries(TECHNICAL_LOGS)) db[table] = [{ id: "old", [column]: age(91) }, { id: "new", [column]: age(89) }];
  for (const table of ["logic_messages", "logic_conversations", "logic_checkpoints", "payment_orders", "digital_agreements", "user_login_history", "admin_audit_log"]) db[table] = [{ id: "kept", created_at: age(400) }];
  assert.equal(await deleteOldLogs(now), Object.keys(TECHNICAL_LOGS).length);
  for (const table of Object.keys(db)) assert.deepEqual(db[table].map((row) => row.id), [table in TECHNICAL_LOGS ? "new" : "kept"], table);
});

test("the list never contains chats, payments, agreements or records that are kept on purpose", () => {
  for (const table of Object.keys(TECHNICAL_LOGS)) assert.doesNotMatch(table, /logic|agent|conversation|message|memor|payment|order|invoice|financial|agreement|audit|login|profile|user_/);
});

test("a table that cannot be cleaned is reported", async () => {
  failing.add("api_usage_logs");
  await assert.rejects(deleteOldLogs(now));
});
