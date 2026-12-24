/** What an engine reports when a reply is finished. `tokens` is the total: prompt and reply together. */
export type EngineUsage = Readonly<{ tokens: number; tokensIn?: number; cachedTokens?: number }>;
export type TokenSplit = Readonly<{ input: number; cached: number; output: number; total: number }>;

const whole = (n: number | undefined) => (Number.isFinite(n) && (n as number) > 0 ? Math.round(n as number) : 0);

/**
 * Splits a reply's tokens into prompt, cached prompt and answer. The prompt is counted once: engines report a total
 * that already contains it. When an engine reports nothing (or no prompt count), the caller's estimates fill the gap.
 */
export function splitUsage(usage: EngineUsage, estimate: Readonly<{ input?: number; output?: number }> = {}): TokenSplit {
  const total = whole(usage.tokens);
  const reportedIn = whole(usage.tokensIn);
  if (!total) {
    const input = reportedIn || whole(estimate.input);
    const output = whole(estimate.output);
    return { input, cached: Math.min(whole(usage.cachedTokens), input), output, total: input + output };
  }
  const input = Math.min(reportedIn || whole(estimate.input), total);
  return { input, cached: Math.min(whole(usage.cachedTokens), input), output: total - input, total };
}
