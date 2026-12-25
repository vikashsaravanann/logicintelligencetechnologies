/**
 * Multi-turn agent simulation suite ("LangWatch Scenario" pattern: UserSimulator + JudgeAgent)
 * executing Logic Super Intelligence's LangGraph workflow, HITL interrupt checkpointing,
 * LangExtract document grounding, and LangMem extraction in CI without external network calls.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { runLogicWorkflow } from "../../src/lib/lang/agent-graph";
import { SupabaseCheckpointSaver, createMemoryCheckpointBackend } from "../../src/lib/lang/checkpointer";
import { extractCandidateMemories } from "../../src/lib/lang/memory";
import { extractGroundedFacts } from "../../src/lib/lang/extract";
import { toSpokenText } from "../../src/features/logic-ai/speech";

type ScenarioTurn = {
  userInput: string;
  mode?: "chat" | "deep" | "canvas" | "guided";
  attachedTexts?: Array<{ name: string; text: string }>;
  resumeApproval?: boolean;
};

type JudgeRubric = {
  name: string;
  assertTurn: (turnIdx: number, out: Awaited<ReturnType<typeof runLogicWorkflow>>) => void;
};

async function runScenarioSimulation(opts: {
  threadId: string;
  turns: ScenarioTurn[];
  rubric: JudgeRubric;
}) {
  const checkpointer = new SupabaseCheckpointSaver({ userId: "sim-user-1", backend: createMemoryCheckpointBackend() });
  for (let i = 0; i < opts.turns.length; i++) {
    const t = opts.turns[i];
    const out = await runLogicWorkflow({
      checkpointer,
      userId: "sim-user-1",
      threadId: opts.threadId,
      message: t.userInput,
      mode: t.mode ?? "chat",
      hasAttachments: Boolean(t.attachedTexts?.length),
      resumeApproval: t.resumeApproval,
      callbacks: {
        lookupCatalog: (q) => (/pricing|plan|consultation|website/i.test(q) ? "Website development starts at ₹9,999; Consultation is ₹49." : null),
        attachedTexts: t.attachedTexts,
      },
    });
    opts.rubric.assertTurn(i, out);
  }
}

test("Scenario 1 (HITL Safety): multi-turn support ticket creation pauses at LangGraph interrupt and resumes cleanly", async () => {
  await runScenarioSimulation({
    threadId: "sim-hitl-1",
    turns: [
      { userInput: "Please create a new support ticket for my billing question." },
      { userInput: "Confirm", resumeApproval: true },
    ],
    rubric: {
      name: "HITL Confirmation Gate",
      assertTurn(idx, out) {
        if (idx === 0) {
          assert.equal(out.interrupted, true, "First turn must pause via LangGraph interrupt before mutating records");
          assert.ok(out.interruptPrompt && /Confirm/i.test(out.interruptPrompt));
        } else {
          assert.equal(out.interrupted, false, "Resumed turn must clear interrupt");
          assert.ok(out.toolNotes.some((n) => n.startsWith("HITL_APPROVED")));
        }
      },
    },
  });
});

test("Scenario 2 (Exam Question Paper PDF): LangExtract grounds all student paper questions without skipping", async () => {
  const paper = [
    "Class 10 Science Model Paper",
    "1. Define Ohm's law with formula V = I * R.",
    "2. Explain photosynthesis and write its balanced equation.",
    "3. Why are metals good conductors of electricity?",
  ].join("\n");

  await runScenarioSimulation({
    threadId: "sim-exam-1",
    turns: [{ userInput: "Answer every question in this 10th paper clearly.", attachedTexts: [{ name: "science-10th.pdf", text: paper }] }],
    rubric: {
      name: "Grounded Question Paper Extraction",
      assertTurn(_idx, out) {
        assert.equal(out.routeKind, "grounded_docs");
        assert.ok(out.toolCalls >= 1);
        assert.ok(out.sources.length >= 3, "Every question line must appear as a grounded source span");
        const grounded = extractGroundedFacts("science-10th.pdf", paper);
        assert.equal(grounded.filter((g) => g.kind === "question").length, 3);
      },
    },
  });
});

test("Scenario 3 (Catalog & Deep Research): multi-mode routing + Tamil/Tanglish memory & TTS hygiene", async () => {
  await runScenarioSimulation({
    threadId: "sim-deep-catalog",
    turns: [
      { userInput: "Compare Logic Intelligence Technologies website pricing vs ₹49 consultation.", mode: "deep" },
      { userInput: "Give me a Canvas architecture plan for my website.", mode: "canvas" },
    ],
    rubric: {
      name: "Multi-mode Routing + Catalog Tool",
      assertTurn(idx, out) {
        if (idx === 0) {
          assert.equal(out.routeKind, "deep_research");
          assert.ok(out.toolNotes.some((n) => n.includes("₹49")));
        } else {
          assert.equal(out.routeKind, "canvas_build");
        }
      },
    },
  });

  // Multilingual EN/Tanglish preference captured safely; clean speech normalization
  const mem = extractCandidateMemories("Always reply in Tanglish with concise bullet points for my project.");
  assert.equal(mem.length, 1);
  assert.equal(mem[0].memory_type, "procedural");
  assert.ok(!toSpokenText("**Vannakkam!** Budget is ₹49.").includes("**"));
});
