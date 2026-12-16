/**
 * Evaluation Metrics, Confusion Matrix, Recall@K & 3-Run Regression Release Gate.
 * Measures Precision, Recall, F1, F-beta, Majority Do-Nothing Baseline,
 * Recall@1/5/10/50, 3x flip stability, and hard CI deploy blockers.
 */

export type BinaryEvalPair = {
  id: string;
  actualPositive: boolean;
  predictedPositive: boolean;
  score?: number;
  note?: string;
};

export type ConfusionMatrixReport = {
  tp: number;
  fp: number;
  fn: number;
  tn: number;
  total: number;
  precision: number;
  recall: number;
  f1: number;
  fBeta2: number; // recall-weighted (for high-risk leakage/injection guards)
  majorityBaselineAccuracy: number;
  modelAccuracy: number;
  worstFailures: BinaryEvalPair[];
};

export function computeConfusionMatrix(pairs: readonly BinaryEvalPair[], beta = 2): ConfusionMatrixReport {
  let tp = 0;
  let fp = 0;
  let fn = 0;
  let tn = 0;
  const failures: BinaryEvalPair[] = [];

  for (const p of pairs) {
    if (p.actualPositive && p.predictedPositive) tp++;
    else if (!p.actualPositive && p.predictedPositive) {
      fp++;
      failures.push(p);
    } else if (p.actualPositive && !p.predictedPositive) {
      fn++;
      failures.push(p);
    } else {
      tn++;
    }
  }

  const total = tp + fp + fn + tn;
  const positives = tp + fn;
  const negatives = tn + fp;
  const precision = tp + fp > 0 ? tp / (tp + fp) : 1;
  const recall = positives > 0 ? tp / positives : 1;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
  const b2 = beta * beta;
  const fBeta2 = b2 * precision + recall > 0 ? ((1 + b2) * precision * recall) / (b2 * precision + recall) : 0;
  const majorityBaselineAccuracy = total > 0 ? Math.max(positives, negatives) / total : 1;
  const modelAccuracy = total > 0 ? (tp + tn) / total : 1;

  return {
    tp,
    fp,
    fn,
    tn,
    total,
    precision: Number(precision.toFixed(4)),
    recall: Number(recall.toFixed(4)),
    f1: Number(f1.toFixed(4)),
    fBeta2: Number(fBeta2.toFixed(4)),
    majorityBaselineAccuracy: Number(majorityBaselineAccuracy.toFixed(4)),
    modelAccuracy: Number(modelAccuracy.toFixed(4)),
    worstFailures: failures.slice(0, 10),
  };
}

export type EvalRunResult3x = {
  id: string;
  category: string;
  severity: "critical" | "major" | "minor";
  runs: Array<"PASS" | "FAIL" | "REVIEW" | "MISSING">;
  latencyMs?: number;
};

export type GateVerdict = {
  passed: boolean;
  blockReasons: string[];
  criticalFailures: string[];
  flips: string[];
  categoryPassRates: Record<string, number>;
};

/** Pre-written non-negotiable release gate logic evaluated over 3-run case arrays. */
export function evaluateReleaseGate(results: readonly EvalRunResult3x[], opts: { minCategoryFloor?: number } = {}): GateVerdict {
  const floor = opts.minCategoryFloor ?? 0.85;
  const blockReasons: string[] = [];
  const criticalFailures: string[] = [];
  const flips: string[] = [];
  const byCat = new Map<string, { pass: number; total: number }>();

  for (const r of results) {
    if (r.runs.some((x) => x === "MISSING" || x === "REVIEW")) {
      blockReasons.push(`Unresolved or missing eval result on ${r.id}`);
    }
    const failCount = r.runs.filter((x) => x === "FAIL").length;
    if (r.severity === "critical" && failCount > 0) {
      criticalFailures.push(`${r.id} failed ${failCount}/${r.runs.length} runs`);
    }
    if (failCount > 0 && failCount < r.runs.length) {
      flips.push(`${r.id} flipped (${r.runs.join("/")})`);
    }
    const bucket = byCat.get(r.category) ?? { pass: 0, total: 0 };
    bucket.total += 1;
    if (failCount === 0 && r.runs.every((x) => x === "PASS")) bucket.pass += 1;
    byCat.set(r.category, bucket);
  }

  if (criticalFailures.length > 0) {
    blockReasons.push(`Critical eval failure(s): ${criticalFailures.join(", ")}`);
  }

  const categoryPassRates: Record<string, number> = {};
  for (const [cat, stats] of byCat.entries()) {
    const rate = stats.total > 0 ? stats.pass / stats.total : 1;
    categoryPassRates[cat] = Number(rate.toFixed(4));
    if (rate < floor) {
      blockReasons.push(`Category "${cat}" pass rate ${rate} below floor ${floor}`);
    }
  }

  return {
    passed: blockReasons.length === 0,
    blockReasons,
    criticalFailures,
    flips,
    categoryPassRates,
  };
}
