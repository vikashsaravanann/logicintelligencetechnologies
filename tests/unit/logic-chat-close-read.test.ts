import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolveRetry } from "../../src/lib/logic/retry";
import { chatFilePaths } from "../../src/lib/logic/chat-files";
import { faqCacheKey, isCacheablePublicFaq } from "../../src/lib/ai/faq-cache";
import { createMemoryCheckpointBackend, SupabaseCheckpointSaver } from "../../src/lib/lang/checkpointer";
import { runLogicWorkflow } from "../../src/lib/lang/agent-graph";

const u = (id: string, content: string) => ({ id, role: "user" as const, content });
const a = (id: string, content: string) => ({ id, role: "assistant" as const, content });

test("retry replaces the answer to the same question", () => {
  assert.deepEqual(resolveRetry([a("a2", "old"), u("u2", "Q2")], "Q2"), { isRetry: true, replaceId: "a2" });
});
test("retry of a saved question with no answer adds no second question", () => {
  assert.deepEqual(resolveRetry([u("u2", "Q2"), a("a1", "A1")], "Q2"), { isRetry: true, replaceId: null });
});
test("retry of a question that was never saved keeps the earlier answer", () => {
  assert.deepEqual(resolveRetry([a("a1", "A1"), u("u1", "Q1")], "Q2"), { isRetry: false, replaceId: null });
  assert.deepEqual(resolveRetry([], "Q2"), { isRetry: false, replaceId: null });
});

test("a personalised answer is never shared", () => {
  const base = { message: "What is Digital Launch Pack price?", modelId: "swift", mode: "default", hasAttachments: false, asksAccount: false, needsLiveWeb: false, hasProject: false, hasAssistant: false, historyLen: 0 };
  assert.equal(isCacheablePublicFaq({ ...base, personalised: false }), true);
  assert.equal(isCacheablePublicFaq({ ...base, personalised: true }), false);
  assert.notEqual(faqCacheKey("swift", "en", base.message), faqCacheKey("swift", "ta", base.message));
  assert.match(faqCacheKey("swift", "en", base.message), /^[a-zA-Z0-9:_-]{1,180}$/);
});

test("deleting a chat touches only the person's own chat files", () => {
  assert.deepEqual(
    chatFilePaths("me", [{ path: "me/1.png" }, { path: "you/2.png" }, { path: "me/projects/p/3.pdf" }, { path: "me/../you/4.png" }, { name: "x" }, null]),
    ["me/1.png"],
  );
  assert.deepEqual(chatFilePaths("me", null), []);
});

test("each turn returns only its own sources and notes", async () => {
  const checkpointer = new SupabaseCheckpointSaver({ userId: "u", backend: createMemoryCheckpointBackend() });
  const run = (message: string) =>
    runLogicWorkflow({ checkpointer, userId: "u", threadId: "t", message, mode: "chat", hasAttachments: false, callbacks: { lookupCatalog: (q) => `catalog: ${q}` } });
  const first = await run("What is the price of a website?");
  const second = await run("What is the maintenance plan?");
  assert.equal(first.toolNotes.length, 1);
  assert.deepEqual(second.toolNotes, ["catalog: What is the maintenance plan?"]);
  assert.equal(second.toolCalls, 1);
  assert.equal(second.traceSteps.length, first.traceSteps.length);
});

test("the chat screen never greets a stranger by the founder's name", () => {
  const src = readFileSync("src/features/logic-ai/LogicApp.tsx", "utf8");
  assert.doesNotMatch(src, /"Vikash"|createwithvikash/);
});

test("with history off, nothing about the message is written down", () => {
  const src = readFileSync("src/app/api/logic/chat/route.ts", "utf8");
  assert.match(src, /saving \? \{\} : \{ backend: createMemoryCheckpointBackend\(\) \}/);
  assert.match(src, /memoryActive && saving \? storeExtractedLangMemories/);
  assert.match(src, /inputPreview: saving \? message : ""/);
});

test("only the assigned person, a support role or the Super Admin can answer a ticket", async () => {
  const { canHandleTicket } = await import("../../src/lib/support/ticket-access");
  assert.equal(canHandleTicket({ userId: "a", role: "developer" }, null), false);
  assert.equal(canHandleTicket({ userId: "a", role: "support" }, null), true);
  assert.equal(canHandleTicket({ userId: "a", role: "support" }, "b"), false);
  assert.equal(canHandleTicket({ userId: "a", role: "developer" }, "a"), true);
  assert.equal(canHandleTicket({ userId: "a", role: "super_admin" }, "b"), true);
});

test("a suspended staff workspace cannot be switched back on by setting a password", () => {
  const src = readFileSync("src/app/api/staff/setup-password/route.ts", "utf8");
  const guard = src.indexOf('["pending_email_verification", "initial_password_change_required"].includes(ws.status)');
  assert.ok(guard > 0 && guard < src.indexOf("updateUser({ password })"));
});

test("staff documents go to the private store only", () => {
  const src = readFileSync("src/app/api/staff/documents/route.ts", "utf8");
  assert.doesNotMatch(src, /staff-avatars|staff-documents/);
  assert.match(src, /WALLET_BUCKET/);
});

test("no invoice or receipt takes GST out of an amount while LIT is not registered", async () => {
  const { GST_REGISTERED } = await import("../../src/config/tax");
  assert.equal(GST_REGISTERED, false);
  const inv = readFileSync("src/app/api/documents/invoice/[invoiceId]/pdf/route.ts", "utf8");
  const rec = readFileSync("src/app/api/documents/receipt/[receiptId]/pdf/route.ts", "utf8");
  const { manualInvoiceData } = await import("../../src/lib/invoices/manual-invoice");
  const old = manualInvoiceData({ id: "1", invoice_code: "X", client_name: "A", client_email: "", amount: 1180, description: "Work", status: "Pending", due_date: null, created_at: "2026-12-25T00:00:00Z" });
  assert.deepEqual([old.subtotal, old.totalTaxAmount, old.totalPayable], [1180, 0, 1180]);
  for (const src of [inv, rec]) assert.doesNotMatch(src, /: 18;|taxRatePercent: 18,/);
});

test("Groundline reads pictures with the same models as Logic chat", () => {
  const src = readFileSync("src/lib/groundline/analyze.ts", "utf8");
  assert.match(src, /VISION_MODELS = \[logicModel\("swift"\)\.visionEngine/);
  assert.doesNotMatch(src, /llama-4/);
});

test("starting a campaign again never restarts a person already in it", () => {
  assert.match(readFileSync("src/lib/outreach/campaigns.ts", "utf8"), /ignoreDuplicates: true/);
});
