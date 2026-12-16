/**
 * LangExtract-style source-grounded document extractor for Logic Super Intelligence.
 *
 * Every extracted fact carries an exact character interval (`start..end`) and
 * 1-based line number in the uploaded file text. Any candidate whose span
 * cannot be verified in the source document (`charInterval === null` or
 * out-of-bounds mismatch) is filtered out by default to prevent hallucinated quotes.
 */

export type CharInterval = {
  start: number;
  end: number;
};

export type ExtractionKind = "amount" | "date" | "identifier" | "question" | "metric" | "clause";

export type ExtractionCandidate = {
  kind: ExtractionKind;
  label: string;
  value: string;
  charInterval: CharInterval | null;
  line: number;
  page?: number;
};

export type GroundedExtraction = ExtractionCandidate & {
  grounded: boolean;
  excerpt: string;
  confidence: number;
};

const PATTERNS: ReadonlyArray<{ kind: ExtractionKind; label: string; re: RegExp; confidence: number }> = [
  {
    kind: "amount",
    label: "Monetary amount",
    re: /(?:₹|Rs\.?|INR|\$|USD|EUR|€)\s?\d[\d,]*(?:\.\d{1,2})?(?:\s*(?:lakh|lakhs|crore|crores|k|K|M))?/g,
    confidence: 0.96,
  },
  {
    kind: "identifier",
    label: "GSTIN / Reference ID",
    re: /\b(?:\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]|(?:INV|QTN|QT|AG|SUP|SUB)-[A-Z0-9-]{4,}|[a-f0-9]{64})\b/g,
    confidence: 0.98,
  },
  {
    kind: "date",
    label: "Date reference",
    re: /\b(?:\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{4}-\d{2}-\d{2}|\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{2,4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{2,4})\b/gi,
    confidence: 0.92,
  },
  {
    kind: "metric",
    label: "Percentage / Timeline",
    re: /\b\d+(?:\.\d+)?(?:\s*%|\s+(?:days?|weeks?|months?|years?|hours?|hrs?|marks?|pts?)\b)/gi,
    confidence: 0.88,
  },
];

const QUESTION_LINE_RE = /^\s*(?:Q(?:uestion)?\.?\s*\d{1,3}[).:\s]+|\d{1,3}[).]\s+[A-Z(])/i;

function computeLineIndex(text: string, offset: number): number {
  let line = 1;
  for (let i = 0; i < offset && i < text.length; i++) {
    if (text.charCodeAt(i) === 10) line++;
  }
  return line;
}

function surroundingExcerpt(text: string, start: number, end: number, radius = 64): string {
  const from = Math.max(0, start - radius);
  const to = Math.min(text.length, end + radius);
  const snippet = text.slice(from, to).replace(/\s+/g, " ").trim();
  return `${from > 0 ? "…" : ""}${snippet}${to < text.length ? "…" : ""}`;
}

/**
 * Verify extraction candidates strictly against `sourceText`.
 * Drops `charInterval === null` and span mismatches unless `includeUngrounded` is true.
 */
export function verifyGroundedExtractions(
  sourceText: string,
  candidates: readonly ExtractionCandidate[],
  opts: { includeUngrounded?: boolean } = {},
): GroundedExtraction[] {
  const out: GroundedExtraction[] = [];
  const seenSpans = new Set<string>();

  for (const c of candidates) {
    if (!c.charInterval) {
      if (opts.includeUngrounded) {
        out.push({ ...c, grounded: false, excerpt: c.value, confidence: 0 });
      }
      continue;
    }

    const { start, end } = c.charInterval;
    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end <= start || end > sourceText.length) {
      if (opts.includeUngrounded) {
        out.push({ ...c, grounded: false, excerpt: c.value, confidence: 0 });
      }
      continue;
    }

    const slice = sourceText.slice(start, end);
    const exactOrTrimmed = slice.trim() === c.value.trim() || slice.includes(c.value.trim());
    if (!exactOrTrimmed) {
      if (opts.includeUngrounded) {
        out.push({ ...c, grounded: false, excerpt: slice, confidence: 0 });
      }
      continue;
    }

    const key = `${c.kind}:${start}:${end}`;
    if (seenSpans.has(key)) continue;
    seenSpans.add(key);

    out.push({
      ...c,
      line: c.line > 0 ? c.line : computeLineIndex(sourceText, start),
      grounded: true,
      excerpt: surroundingExcerpt(sourceText, start, end),
      confidence: c.kind === "identifier" ? 0.98 : c.kind === "amount" ? 0.96 : 0.9,
    });
  }

  return out;
}

/** Extract and source-ground key facts, figures, IDs, dates and exam questions from file text. */
export function extractGroundedFacts(fileName: string, text: string, maxItems = 18): GroundedExtraction[] {
  if (!text || !text.trim()) return [];
  const candidates: ExtractionCandidate[] = [];

  for (const spec of PATTERNS) {
    const re = new RegExp(spec.re.source, spec.re.flags);
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      const value = m[0].trim();
      if (!value) continue;
      candidates.push({
        kind: spec.kind,
        label: spec.label,
        value,
        charInterval: { start: m.index, end: m.index + m[0].length },
        line: computeLineIndex(text, m.index),
      });
      if (candidates.length >= 64) break;
    }
  }

  // Detect numbered exam/question lines so 10th/12th/college papers stay complete and grounded.
  let offset = 0;
  let lineNum = 0;
  for (const rawLine of text.split("\n")) {
    lineNum++;
    const trimmed = rawLine.trim();
    if (trimmed.length >= 12 && trimmed.length <= 260 && QUESTION_LINE_RE.test(rawLine)) {
      const leadOffset = offset + rawLine.indexOf(trimmed);
      candidates.push({
        kind: "question",
        label: `Question (${fileName})`,
        value: trimmed,
        charInterval: { start: leadOffset, end: leadOffset + trimmed.length },
        line: lineNum,
      });
    }
    offset += rawLine.length + 1;
    if (candidates.length >= 80) break;
  }

  return verifyGroundedExtractions(text, candidates).slice(0, maxItems);
}

/** Render a concise prompt block listing only source-grounded spans for the LLM. */
export function formatGroundedSummary(fileName: string, extractions: readonly GroundedExtraction[]): string {
  const grounded = extractions.filter((e) => e.grounded);
  if (!grounded.length) return "";
  const lines = grounded.map(
    (e) => `- [${e.kind.toUpperCase()} | Line ${e.line}, chars ${e.charInterval!.start}..${e.charInterval!.end}] ${e.value}`,
  );
  return `SOURCE-GROUNDED SPANS (${fileName}):\n${lines.join("\n")}`;
}

/** Convert grounded spans into Logic chat `View sources` cards. */
export function toGroundedSourceItems(
  fileName: string,
  extractions: readonly GroundedExtraction[],
  limit = 4,
): { label: string; snippet: string }[] {
  return extractions
    .filter((e) => e.grounded && e.charInterval)
    .slice(0, limit)
    .map((e) => ({
      label: `${fileName} · Line ${e.line} (${e.kind})`,
      snippet: e.excerpt,
    }));
}
