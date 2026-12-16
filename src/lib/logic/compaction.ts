/** Keep the most recent turns that fit in `maxChars`; always keeps the newest one (trimmed if needed). */
export function fitTurns<T extends { content: string }>(turns: T[], maxChars: number): T[] {
  const kept: T[] = [];
  let used = 0;
  for (let i = turns.length - 1; i >= 0; i--) {
    const t = turns[i];
    if (kept.length === 0) {
      const content = t.content.length > maxChars ? t.content.slice(0, maxChars) : t.content;
      kept.unshift({ ...t, content });
      used += content.length;
      continue;
    }
    if (used + t.content.length > maxChars) break;
    kept.unshift(t);
    used += t.content.length;
  }
  // Chat APIs expect the history to start with a user turn.
  while (kept.length > 1 && (kept[0] as { role?: string }).role === "assistant") kept.shift();
  return kept;
}

/**
 * Compact older conversation turns when a chat grows beyond the active context
 * budget ("400k" = lean/fast compaction; "1m" = extended history before compacting).
 * Returns the recent verbatim turns plus a concise summary of earlier turns.
 */
export function compactConversationTurns<T extends { role?: string; content: string }>(
  turns: T[],
  contextWindow: "400k" | "1m" = "400k",
): { turns: T[]; compactedCount: number; summary: string } {
  const recentBudget = contextWindow === "1m" ? 7500 : 3000;
  const kept = fitTurns(turns, recentBudget);
  const droppedCount = Math.max(0, turns.length - kept.length);
  if (droppedCount === 0) return { turns: kept, compactedCount: 0, summary: "" };

  const dropped = turns.slice(0, droppedCount);
  const summaryBudget = contextWindow === "1m" ? 2200 : 1100;
  const itemLimit = contextWindow === "1m" ? 220 : 140;
  const bullets: string[] = [];
  let used = 0;

  for (const t of dropped) {
    const clean = t.content.replace(/\s+/g, " ").trim();
    if (!clean) continue;
    const roleLabel = t.role === "assistant" ? "Assistant" : "User";
    const line = `- ${roleLabel}: ${clean.length > itemLimit ? `${clean.slice(0, itemLimit).trimEnd()}…` : clean}`;
    if (used + line.length + 1 > summaryBudget) break;
    bullets.push(line);
    used += line.length + 1;
  }

  return {
    turns: kept,
    compactedCount: droppedCount,
    summary: bullets.length
      ? `COMPACTED EARLIER CONVERSATION (${droppedCount} earlier turn${droppedCount === 1 ? "" : "s"} in ${contextWindow.toUpperCase()} mode):\n${bullets.join("\n")}`
      : "",
  };
}
