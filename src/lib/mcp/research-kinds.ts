import type { LiveNeed } from "@/lib/logic/live-search";

/** Kinds offered by the logic_web_research MCP tool. */
export const RESEARCH_KINDS = ["auto", "web", "news", "weather", "aqi", "fx", "crypto", "stocks", "wiki", "places", "locate", "distance"] as const;
export type ResearchKind = (typeof RESEARCH_KINDS)[number];

/** The tool's public names mapped to the search engine's kinds. */
const ALIAS: Partial<Record<ResearchKind, LiveNeed>> = { stocks: "markets" };

/**
 * Search kinds to try, in order: the one asked for, then the kind detected from
 * the question (e.g. "places" asked for a village → "locate"), then general web.
 * Pure: `detected` is liveNeed(query), passed in by the caller.
 */
export function researchKinds(kind: ResearchKind, detected: LiveNeed | null): LiveNeed[] {
  const first: LiveNeed = kind === "auto" ? (detected ?? "web") : (ALIAS[kind] ?? (kind as LiveNeed));
  return [...new Set<LiveNeed>([first, ...(detected ? [detected] : []), "web"])];
}
