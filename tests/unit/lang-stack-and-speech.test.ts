import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { emptyCheckpoint, type CheckpointMetadata } from "@langchain/langgraph-checkpoint";
import { chunkSpeechText, toSpokenText } from "../../src/features/logic-ai/speech";
import { extractGroundedFacts, formatGroundedSummary, toGroundedSourceItems, verifyGroundedExtractions } from "../../src/lib/lang/extract";
import { classifyMemoryType, deduplicateMemories, extractCandidateMemories, formatTypedMemoriesBlock } from "../../src/lib/lang/memory";
import { SupabaseCheckpointSaver, createTestCheckpointBackend } from "../../src/lib/lang/checkpointer";
import { CONNECTORS, PLUGINS } from "../../src/config/plugins";
import { LOGIC_PLANS } from "../../src/config/logic-plans";
import { OPUS_COMPLEX_UPGRADE_PITCH, isComplexOpusPrompt } from "../../src/lib/ai/prompt-contracts";

test("speech: toSpokenText normalizes markdown, currency, decimals and code blocks cleanly", () => {
  const md = [
    "### Hello Vikash 👋",
    "",
    "**Logic Symphony 0.1** consultation is ₹49 only.",
    "- Fast turnaround → 5–7 days",
    "```ts",
    "const x = 42;",
    "```",
    "Visit [Contact](https://www.logicintelligencetechnologies.in/contact).",
  ].join("\n");

  const spoken = toSpokenText(md);
  assert.ok(!spoken.includes("###"));
  assert.ok(!spoken.includes("**"));
  assert.ok(!spoken.includes("```"));
  assert.ok(!spoken.includes("👋"));
  assert.ok(spoken.includes("Logic Symphony 0 point 1"));
  assert.ok(spoken.includes("49 rupees"));
  assert.ok(spoken.includes("Code example shown on screen"));
});

test("speech: chunkSpeechText splits long spoken prose into sentence-aligned chunks under limit", () => {
  const prose = Array.from({ length: 18 }, (_, i) => `Sentence number ${i + 1} explains Logic Intelligence Technologies services cleanly.`).join(" ");
  const chunks = chunkSpeechText(prose, 220);
  assert.ok(chunks.length >= 4);
  for (const c of chunks) {
    assert.ok(c.length <= 220, `chunk exceeded maxChars: ${c.length}`);
  }
});

test("langextract: extracts real spans and rejects ungrounded or mismatched intervals", () => {
  const doc = [
    "Invoice INV-2026-109 dated 16 Dec 2026",
    "Total Amount: ₹24,999 including 18% GST.",
    "Q1. State Ohm's Law and define 1 ohm resistance.",
    "Q2. Explain Newton's Second Law with an example.",
  ].join("\n");

  const extracted = extractGroundedFacts("exam-and-invoice.txt", doc);
  assert.ok(extracted.length >= 5);
  assert.ok(extracted.some((e) => e.kind === "identifier" && e.value === "INV-2026-109"));
  assert.ok(extracted.some((e) => e.kind === "amount" && e.value.includes("24,999")));
  assert.ok(extracted.filter((e) => e.kind === "question").length === 2);

  const summary = formatGroundedSummary("exam-and-invoice.txt", extracted);
  assert.ok(summary.includes("Line 1"));
  const sources = toGroundedSourceItems("exam-and-invoice.txt", extracted);
  assert.ok(sources.length > 0);

  // Strict ungrounded filtering: charInterval=null and hallucinated substring are rejected
  const verified = verifyGroundedExtractions(doc, [
    { kind: "amount", label: "Hallucinated", value: "₹999,999", charInterval: null, line: 1 },
    { kind: "amount", label: "Wrong span", value: "₹999,999", charInterval: { start: 0, end: 7 }, line: 1 },
    { kind: "identifier", label: "Valid", value: "INV-2026-109", charInterval: { start: 8, end: 20 }, line: 1 },
  ]);
  assert.equal(verified.length, 1);
  assert.equal(verified[0].value, "INV-2026-109");
});

test("langmem: classifies semantic, episodic, procedural memories and filters secrets/duplicates", () => {
  assert.equal(classifyMemoryType("Always reply in crisp bullet points using TypeScript."), "procedural");
  assert.equal(classifyMemoryType("Last week we decided on Next.js App Router for the portal."), "episodic");
  assert.equal(classifyMemoryType("My company is Logic Intelligence Technologies based in Tamil Nadu."), "semantic");

  const extracted = extractCandidateMemories(
    "Remember that I prefer Tanglish replies with short bullet points. My secret password=SuperSecret123! Do not leak lit_sk_abcdef1234567890 or lsi_live_0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef.",
  );
  assert.ok(extracted.length >= 1);
  assert.ok(extracted.every((m) => !m.content.includes("SuperSecret123") && !m.content.includes("lit_sk_") && !m.content.includes("lsi_live_")));

  const deduped = deduplicateMemories(extracted, [{ content: "I prefer Tanglish replies with short bullet points" }]);
  assert.equal(deduped.length, 0);

  const block = formatTypedMemoriesBlock([
    { content: "Prefer concise bullet points", memory_type: "procedural" },
    { content: "Building healthcare workflows", memory_type: "semantic" },
  ]);
  assert.ok(block.includes("Procedural style & workflow preferences"));
  assert.ok(block.includes("Semantic facts about the user"));
});

test("langgraph checkpointer: persists checkpoints, intermediate writes sort order, and deletes cleanly", async () => {
  const saver = new SupabaseCheckpointSaver({ userId: "user-123", backend: createTestCheckpointBackend() });
  const cp = emptyCheckpoint();
  cp.channel_values = { messages: ["hello"] };
  const metadata: CheckpointMetadata = { source: "loop", step: 1, parents: {} };

  const nextCfg = await saver.put({ configurable: { thread_id: "thread-abc", checkpoint_ns: "" } }, cp, metadata, {});
  await saver.putWrites(nextCfg, [["draft", "v2"]], "task-1", "b");
  await saver.putWrites(nextCfg, [["draft", "v1"]], "task-0", "a");

  const loaded = await saver.getTuple({ configurable: { thread_id: "thread-abc", checkpoint_ns: "" } });
  assert.ok(loaded);
  assert.equal(loaded.checkpoint.id, cp.id);
  assert.deepEqual(loaded.pendingWrites, [
    ["task-0", "draft", "v1"],
    ["task-1", "draft", "v2"],
  ]);

  await saver.deleteThread("thread-abc");
  const afterDelete = await saver.getTuple({ configurable: { thread_id: "thread-abc", checkpoint_ns: "" } });
  assert.equal(afterDelete, undefined);
});

test("connectors & plugins catalog: authentic circular assets exist on disk and match brand rules", () => {
  const pub = path.resolve(process.cwd(), "public");
  assert.ok(CONNECTORS.length >= 4);
  assert.ok(PLUGINS.length >= 4);
  for (const item of [...CONNECTORS, ...PLUGINS]) {
    assert.ok(item.iconSrc.startsWith("/images/"), `${item.id} must use local /images asset`);
    const abs = path.join(pub, item.iconSrc.replace(/^\//, ""));
    assert.ok(fs.existsSync(abs), `missing icon asset on disk: ${abs}`);
    assert.ok(!/VoiceShield|Private Limited/i.test(`${item.name} ${item.description}`));
  }
});

test("plans: token-consumption budgets scale strictly across account, plus, pro and max", () => {
  const paidOrFree = LOGIC_PLANS.slice(0, 4);
  for (let i = 1; i < paidOrFree.length; i++) {
    const prev = paidOrFree[i - 1].limits!;
    const curr = paidOrFree[i].limits!;
    assert.ok(curr.tokensPerSession > prev.tokensPerSession, `${paidOrFree[i].id} session tokens > ${paidOrFree[i - 1].id}`);
    assert.ok(curr.tokensPerWeek > prev.tokensPerWeek, `${paidOrFree[i].id} week tokens > ${paidOrFree[i - 1].id}`);
  }
  assert.equal(isComplexOpusPrompt({ message: "Hi, what is 2+2?", mode: "default", fileCount: 0 }), false);
  assert.equal(isComplexOpusPrompt({ message: "Give me a detailed analysis of 2021 to 2026 12th public exam trends", mode: "default", fileCount: 1 }), true);
  assert.ok(OPUS_COMPLEX_UPGRADE_PITCH.includes("Plus") && OPUS_COMPLEX_UPGRADE_PITCH.includes("Pro"));
});
