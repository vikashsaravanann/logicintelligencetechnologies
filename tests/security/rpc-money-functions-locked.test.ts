import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";

// reconcile_and_approve_payment took the admin id as a parameter and was callable by
// any signed-in user. Money RPCs must be service-role only.
test("payment and quotation RPCs are revoked from anon and authenticated", () => {
  const dir = new URL("../../supabase/migrations/", import.meta.url);
  const sql = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort().map((f) => readFileSync(new URL(f, dir), "utf8")).join("\n");
  for (const fn of ["reconcile_and_approve_payment", "accept_quotation_v6", "request_quotation_revision_v6"]) {
    assert.match(sql, new RegExp(`REVOKE EXECUTE ON FUNCTION public\\.${fn}\\([^)]*\\) FROM PUBLIC, anon, authenticated`), fn);
  }
});
test("the app never calls money RPCs with a user session", () => {
  const src = readFileSync(new URL("../../src/lib/quotations/db.ts", import.meta.url), "utf8");
  assert.doesNotMatch(src, /(?<!supabaseAdmin)\.rpc\(\s*"(accept_quotation_v6|request_quotation_revision_v6)"/);
});
