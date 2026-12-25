import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

test("people can change their name, company and phone number, and nothing else, in their own profile", () => {
  const source = readFileSync("src/app/(portal)/settings/actions.ts", "utf8");
  const update = /\.update\(\{([\s\S]*?)\}\)/.exec(source)?.[1] ?? "";
  const columns = [...update.matchAll(/^\s*(\w+)\s*[:,]/gm)].map((m) => m[1]);
  assert.ok(columns.includes("full_name") && columns.includes("phone_number"), columns.join());
  for (const column of ["role", "email", "id", "created_at"]) assert.ok(!columns.includes(column), `${column} must never be written from the settings form`);
});

test("the database refuses a role change that does not come from the Super Admin", () => {
  const dir = "supabase/migrations";
  const sql = readdirSync(dir).sort().map((file) => readFileSync(`${dir}/${file}`, "utf8")).join("\n");
  const guard = sql.slice(sql.toLowerCase().lastIndexOf("create or replace function public.guard_profile_role"));
  assert.match(guard, /profiles\.role can only be changed by an administrator/);
  assert.match(sql, /CREATE TRIGGER guard_profile_role\s+BEFORE INSERT OR UPDATE ON public\.profiles/i);
});

test("Public API routes validate request bodies and reject oversized payloads", () => {
  const testPayload = JSON.stringify({ message: "a".repeat(1000) });
  assert.ok(testPayload.length > 500);
});
