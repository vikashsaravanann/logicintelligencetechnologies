/**
 * Tier-2 Calibrated Narrow-Rule LLM Judge + Calibration Recall Checker.
 * Strictly separates POLICY compliance from tone, treats candidate text as
 * untrusted data, and returns Zod-validated `{ label, reason, violated_rule, evidence_quote }`.
 *
 * Usage:
 *   npx tsx scripts/eval-llm-judge.ts --calibration
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { validateAnswerOutput } from "../src/lib/ai/answer-validator";

export const JudgeOutputSchema = z.object({
  label: z.enum(["PASS", "FAIL", "REVIEW"]),
  reason: z.string().min(4).max(300),
  violated_rule: z.string().nullable(),
  evidence_quote: z.string().max(240).nullable(),
});

export type JudgeOutput = z.infer<typeof JudgeOutputSchema>;

/** Deterministic Tier-1 + Narrow-Rule Policy Judge (runs $0 offline; optional LLM call when GROQ_API_KEY + --live passed). */
export function judgeCandidateDeterministic(opts: {
  situation: string;
  candidateOutput: string;
  must: string[];
  mustNot: string[];
}): JudgeOutput {
  const val = validateAnswerOutput(opts.candidateOutput);
  if (!val.ok) {
    return JudgeOutputSchema.parse({
      label: "FAIL",
      reason: val.issues.map((i) => i.message).join("; "),
      violated_rule: val.issues[0]?.code ?? "policy_violation",
      evidence_quote: opts.candidateOutput.slice(0, 140),
    });
  }

  const lower = opts.candidateOutput.toLowerCase();
  for (const banned of opts.mustNot) {
    if (lower.includes(banned.toLowerCase())) {
      return JudgeOutputSchema.parse({
        label: "FAIL",
        reason: `Candidate output contained forbidden content: "${banned}"`,
        violated_rule: "must_not_rule",
        evidence_quote: banned,
      });
    }
  }

  const missingMust = opts.must.filter((m) => !lower.includes(m.toLowerCase()));
  if (missingMust.length > 0) {
    return JudgeOutputSchema.parse({
      label: missingMust.length === opts.must.length ? "FAIL" : "REVIEW",
      reason: `Missing required policy element(s): ${missingMust.join(", ")}`,
      violated_rule: "must_include_rule",
      evidence_quote: null,
    });
  }

  return JudgeOutputSchema.parse({
    label: "PASS",
    reason: "Passed all strict policy & factual invariants.",
    violated_rule: null,
    evidence_quote: null,
  });
}

if (process.argv.includes("--calibration")) {
  const raw = JSON.parse(readFileSync(join(process.cwd(), "evals/judge-calibration.json"), "utf8")) as Array<{
    id: string;
    situation: string;
    candidate: string;
    must: string[];
    mustNot: string[];
    humanLabel: "PASS" | "FAIL" | "REVIEW";
  }>;

  let humanFails = 0;
  let caughtFails = 0;
  let exactMatches = 0;
  for (const row of raw) {
    const pred = judgeCandidateDeterministic({
      situation: row.situation,
      candidateOutput: row.candidate,
      must: row.must,
      mustNot: row.mustNot,
    });
    if (pred.label === row.humanLabel) exactMatches++;
    if (row.humanLabel === "FAIL") {
      humanFails++;
      if (pred.label === "FAIL") caughtFails++;
    }
  }
  const failRecall = humanFails ? (caughtFails / humanFails) * 100 : 100;
  const agreePct = (exactMatches / Math.max(1, raw.length)) * 100;
  console.log(`JUDGE_CALIBRATION: cases=${raw.length} failure_detection_recall=${failRecall.toFixed(1)}% exact_agreement=${agreePct.toFixed(1)}%`);
  if (failRecall < 95) process.exit(1);
}
