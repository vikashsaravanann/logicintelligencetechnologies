/**
 * Stackable RAG Retrieval Handshake:
 * 1. Resolve pre-retrieval permission scope strictly BEFORE querying.
 * 2. Run Hybrid RRF SQL/lexical retrieval (handled cleanly inside `retrieveKnowledge`).
 * 3. Cross-Relevance Reranker promotes highest-signal chunks into top 4-5.
 * 4. Corrective RAG (CRAG) grades context as `CORRECT` | `INCORRECT` | `AMBIGUOUS`
 *    and triggers clean live/secondary fallback when chunks are insufficient.
 */

import type { KnowledgeChunk } from "@/lib/ai/rag";

export type PreRetrievalScope = {
  userId: string | null;
  authenticated: boolean;
  allowPublicKnowledge: boolean;
  allowPersonalAccount: boolean;
  allowPersonalMemory: boolean;
  allowLiveWebFallback: boolean;
};

export type CragVerdict = "CORRECT" | "INCORRECT" | "AMBIGUOUS";

export type RerankedChunk = KnowledgeChunk & {
  rerankScore: number;
};

export type CragResult = {
  verdict: CragVerdict;
  kept: RerankedChunk[];
  discardedCount: number;
  shouldFallbackWeb: boolean;
  topScore: number;
};

const TANGLISH_CANONICAL: ReadonlyArray<[RegExp, string]> = [
  [/\b(?:evlo|evvalavu|evalo|kattanam|price\s*enna)\b|எவ்வளவு|கட்டணம்/gi, "pricing cost fee"],
  [/\b(?:eppadi|epdi|vilakkam)\b|எப்படி/gi, "how it works workflow details"],
  [/\b(?:udavi|support\s*venum)\b|உதவி/gi, "support contact whatsapp"],
  [/\b(?:gst\s*serndhu|vari)\b/gi, "gst tax breakdown"],
  [/\b(?:bro|anna|sir)\b/gi, ""],
];

/** Query transformation normalizing Tamil/Tanglish/abbreviated prompts before Hybrid RRF lookup. */
export function transformSearchQuery(rawQuery: string): string {
  let expanded = rawQuery.trim();
  const appends: string[] = [];
  for (const [re, add] of TANGLISH_CANONICAL) {
    if (re.test(expanded) && add) appends.push(add);
  }
  if (appends.length) expanded = `${expanded} ${appends.join(" ")}`.trim();
  return expanded.slice(0, 500);
}

/** Resolve server-side permissions strictly BEFORE running any retrieval step. */
export function resolvePreRetrievalScope(opts: {
  userId: string | null;
  emailConfirmed: boolean;
  proFeatures: boolean;
  memoryEnabled: boolean;
  allowLiveWeb: boolean;
}): PreRetrievalScope {
  const verified = Boolean(opts.userId && opts.emailConfirmed);
  return {
    userId: opts.userId,
    authenticated: verified,
    allowPublicKnowledge: true,
    allowPersonalAccount: verified,
    allowPersonalMemory: verified && opts.proFeatures && opts.memoryEnabled,
    allowLiveWebFallback: opts.allowLiveWeb,
  };
}

const STOPWORDS = new Set([
  "the", "and", "for", "with", "that", "this", "what", "how", "when", "where", "your",
  "about", "from", "have", "does", "can", "you", "please", "tell", "give", "much", "cost",
]);

function queryTerms(query: string): string[] {
  return query
    .toLowerCase()
    .split(/[^a-z0-9\u0b80-\u0bff₹.%-]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));
}

/** Cross-relevance pairwise scoring reading [query, candidate title + content] together. */
export function rerankChunks(query: string, chunks: readonly KnowledgeChunk[], topK = 5): RerankedChunk[] {
  if (!chunks.length) return [];
  const terms = queryTerms(query);
  const qLower = query.toLowerCase().trim();

  const scored: RerankedChunk[] = chunks.map((chunk) => {
    const title = chunk.title.toLowerCase();
    const body = chunk.content.toLowerCase();
    const hay = `${title} ${body}`;
    let score = typeof chunk.rank === "number" ? Math.min(chunk.rank * 4, 2.0) : 0;

    // Exact code / currency / phrase bonuses
    const exactTokens = qLower.match(/(?:udyam-[a-z0-9-]+|csc-[a-z0-9-]+|₹\s?\d[\d,]*|\d+\.\d+%)/gi) ?? [];
    for (const tok of exactTokens) {
      const normalized = tok.toLowerCase().replace(/\s+/g, "");
      if (hay.replace(/\s+/g, "").includes(normalized)) score += 3.5;
    }

    let matchedTerms = 0;
    for (const term of terms) {
      if (title.includes(term)) {
        score += 1.4;
        matchedTerms += 1;
      } else if (body.includes(term)) {
        score += 0.8;
        matchedTerms += 1;
      }
    }

    if (terms.length > 0) {
      score += (matchedTerms / terms.length) * 2.0;
    }

    // Price constraint boost when user asks pricing/plans/terms
    if (chunk.is_price_constrained && /(price|cost|gst|plan|pack|rupee|₹|payment|refund|consultation)/i.test(query)) {
      score += 0.85;
    }

    return {
      ...chunk,
      rerankScore: Number(score.toFixed(4)),
    };
  });

  return scored.sort((a, b) => b.rerankScore - a.rerankScore).slice(0, Math.max(1, topK));
}

/**
 * Corrective RAG (CRAG) relevance grader:
 * - CORRECT: strong grounded evidence retrieved; drop low-signal tail chunks.
 * - AMBIGUOUS: partial evidence; keep trimmed chunks + allow live/fallback enrichment.
 * - INCORRECT: retrieved chunks miss the query; discard chunks and route to fallback.
 */
export function gradeCragRelevance(query: string, reranked: readonly RerankedChunk[]): CragResult {
  if (!reranked.length) {
    return { verdict: "INCORRECT", kept: [], discardedCount: 0, shouldFallbackWeb: true, topScore: 0 };
  }

  const topScore = reranked[0].rerankScore;
  if (topScore >= 2.1) {
    const kept = reranked.filter((c) => c.rerankScore >= Math.max(1.2, topScore * 0.42));
    return {
      verdict: "CORRECT",
      kept,
      discardedCount: reranked.length - kept.length,
      shouldFallbackWeb: false,
      topScore,
    };
  }

  if (topScore >= 0.95) {
    const kept = reranked.filter((c) => c.rerankScore >= 0.95).slice(0, 3);
    return {
      verdict: "AMBIGUOUS",
      kept,
      discardedCount: reranked.length - kept.length,
      shouldFallbackWeb: true,
      topScore,
    };
  }

  return {
    verdict: "INCORRECT",
    kept: [],
    discardedCount: reranked.length,
    shouldFallbackWeb: true,
    topScore,
  };
}
