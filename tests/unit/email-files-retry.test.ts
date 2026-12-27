import assert from "node:assert/strict";
import { test } from "node:test";
import { fakeDb, type Tables } from "../helpers/fake-db";

const put = (id: string, exports: unknown) => { const p = require.resolve(id); require.cache[p] = { id: p, filename: p, loaded: true, exports } as unknown as NodeModule; };
const tables: Tables = { email_outbox: [{ id: "m1", attachment_refs: null }] };
let storage: "ok" | "broken" = "ok";
const saved = new Map<string, Buffer>();
put("server-only", {});
put("../../src/lib/supabase/admin", { supabaseAdmin: { ...fakeDb(tables), storage: { from: () => ({ upload: async (path: string, bytes: Buffer) => { if (storage === "broken") return { error: { message: "down" } }; saved.set(path, bytes); return { error: null }; }, download: async (path: string) => ({ data: saved.has(path) ? { arrayBuffer: async () => saved.get(path)! } : null, error: null }) }) } } });

test("an email that is tried again still has its file, unchanged", async () => {
  /* eslint-disable-next-line @typescript-eslint/no-require-imports */
  const { keepFiles, resolveAndVerifyAttachments } = require("../../src/lib/email/attachments") as typeof import("../../src/lib/email/attachments");
  const pdf = Buffer.from("%PDF-1.7 invoice");
  assert.equal(await keepFiles("m1", [{ filename: "Invoice 7.pdf", content: pdf, contentType: "application/pdf" }]), true);
  const refs = tables.email_outbox[0].attachment_refs as Parameters<typeof resolveAndVerifyAttachments>[0];
  assert.equal(refs!.length, 1);
  const again = await resolveAndVerifyAttachments(refs);
  assert.ok(Buffer.from(again[0].content as Buffer).equals(pdf));
  saved.set(refs![0].storagePath, Buffer.from("%PDF-1.7 changed"));
  await assert.rejects(resolveAndVerifyAttachments(refs), /Integrity mismatch/);
  storage = "broken";
  assert.equal(await keepFiles("m1", [{ filename: "a.pdf", content: pdf, contentType: "application/pdf" }]), false, "then there is no second try without the file");
});
