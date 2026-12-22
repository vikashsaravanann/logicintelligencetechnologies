/**
 * Logic Super Intelligence model lineup. Shared by server and client (no secrets).
 * Each model runs on leading open models through LIT's Groq account, with a
 * fallback chain; the names are LIT's own.
 */
import type { LogicPlanId } from "@/config/logic-plans";

export const MODEL_ID_VALUES = ["swift", "core", "prism", "forge", "apex"] as const;
export type LogicModelId = (typeof MODEL_ID_VALUES)[number];

/** Zod-friendly: maps old or API ids to the new id before validation. */
export function normalizeModelInput(v: unknown): unknown {
  return typeof v === "string" ? (resolveModelId(v) ?? v) : v;
}

/** Old ids (before the 1.0 lineup) still work and map to the closest new model. */
export const LEGACY_MODEL_ALIASES: Readonly<Record<string, LogicModelId>> = {
  opus: "swift",
  cadence: "core",
  symphony: "apex",
  "logic-opus-0.1": "swift",
  "logic-cadence-0.1": "core",
  "logic-symphony-0.1": "apex",
};

export type LogicModel = {
  id: LogicModelId;
  /** Public API id, e.g. logic-swift-1.0. */
  apiId: string;
  label: string;
  short: string;
  description: string;
  /** Lowest plan that can use it. */
  minPlan: LogicPlanId;
  /** Groq engine chain, tried in order. */
  engines: string[];
  /** Engine used when the message has images. */
  visionEngine: string;
  /** Run the extra research + self-check pass. */
  deep: boolean;
  /** Reasoning effort for engines that support it (gpt-oss). */
  effort: "low" | "medium" | "high";
  /** Can use Groq's built-in browser search tool. */
  tools: boolean;
};

export const LOGIC_MODELS: LogicModel[] = [
  {
    id: "swift",
    apiId: "logic-swift-1.0",
    label: "Logic Swift 1.0",
    short: "Swift",
    description: "Fastest answers for everyday questions",
    minPlan: "included",
    engines: ["openai/gpt-oss-20b", "openai/gpt-oss-120b", "qwen/qwen3.8-27b"],
    visionEngine: "qwen/qwen3.8-27b",
    deep: false,
    effort: "low",
    tools: false,
  },
  {
    id: "core",
    apiId: "logic-core-1.0",
    label: "Logic Core 1.0",
    short: "Core",
    description: "Balanced reasoning, writing and Tamil / Tanglish",
    minPlan: "included",
    engines: ["openai/gpt-oss-20b", "openai/gpt-oss-120b", "qwen/qwen3.8-27b"],
    visionEngine: "qwen/qwen3.8-27b",
    deep: false,
    effort: "medium",
    tools: false,
  },
  {
    id: "prism",
    apiId: "logic-prism-1.0",
    label: "Logic Prism 1.0",
    short: "Prism",
    description: "Images, long documents, coding and multilingual detail",
    minPlan: "included",
    engines: ["qwen/qwen3.8-27b", "openai/gpt-oss-120b", "openai/gpt-oss-20b"],
    visionEngine: "qwen/qwen3.8-27b",
    deep: true,
    effort: "medium",
    tools: false,
  },
  {
    id: "forge",
    apiId: "logic-forge-1.0",
    label: "Logic Forge 1.0",
    short: "Forge",
    description: "Live web research and tool use",
    minPlan: "included",
    engines: ["openai/gpt-oss-120b", "openai/gpt-oss-20b", "qwen/qwen3.8-27b"],
    visionEngine: "qwen/qwen3.8-27b",
    deep: true,
    effort: "medium",
    tools: true,
  },
  {
    id: "apex",
    apiId: "logic-apex-1.0",
    label: "Logic Apex 1.0",
    short: "Apex",
    description: "Deepest reasoning for hard problems",
    minPlan: "pro",
    engines: ["openai/gpt-oss-120b", "qwen/qwen3.8-27b", "openai/gpt-oss-20b"],
    visionEngine: "qwen/qwen3.8-27b",
    deep: true,
    effort: "high",
    tools: true,
  },
];

/** Accepts a new id, an API id (logic-core-1.0) or a legacy id; null when unknown. */
export function resolveModelId(id: string | null | undefined): LogicModelId | null {
  const key = (id ?? "").trim().toLowerCase();
  if (!key) return null;
  const direct = LOGIC_MODELS.find((m) => m.id === key || m.apiId === key || m.label.toLowerCase() === key);
  if (direct) return direct.id;
  return LEGACY_MODEL_ALIASES[key] ?? null;
}

const RANK: Record<LogicPlanId, number> = { included: 0, plus: 1, pro: 2, max: 3, team: 3, enterprise: 3 };

export function planRank(plan: LogicPlanId): number {
  return RANK[plan] ?? 0;
}

/**
 * Swift, Core, Prism and Forge come with every Logic Intelligence Technologies
 * account; Logic Apex 1.0 needs Pro, Max, Team or Enterprise.
 */
export function canUseModel(plan: LogicPlanId, model: string): boolean {
  const id = resolveModelId(model);
  if (!id) return false;
  const m = LOGIC_MODELS.find((x) => x.id === id)!;
  return planRank(plan) >= planRank(m.minPlan);
}

/** Plans that can use a model, for upgrade messages. */
export function modelPlanLabel(model: Pick<LogicModel, "minPlan">): string {
  return model.minPlan === "plus" ? "Plus, Pro, Max, Team and Enterprise" : model.minPlan === "pro" ? "Pro, Max, Team and Enterprise" : "every";
}

/** Pro, Max and Enterprise unlock Personal Intelligence, Task, Voice and Browser settings. */
export function hasProFeatures(plan: LogicPlanId): boolean {
  return planRank(plan) >= planRank("pro");
}

export function logicModel(id: string | null | undefined): LogicModel {
  const resolved = resolveModelId(id);
  return LOGIC_MODELS.find((m) => m.id === resolved) ?? LOGIC_MODELS[0];
}

/** Custom assistants allowed per plan. */
export function assistantLimit(plan: LogicPlanId): number {
  const r = planRank(plan);
  return r >= 2 ? 100 : r === 1 ? 5 : 1;
}

/**
 * Calls per model for the Console traffic chart, in catalogue order (all five
 * models, zeros included). Recorded ids may be API ids, labels or legacy
 * aliases; anything unknown is counted as "Other" so it is never misfiled.
 */
export function modelMixFromUsage(rows: ReadonlyArray<{ model?: string | null }>): { id: LogicModelId | "other"; name: string; calls: number }[] {
  const counts = new Map<LogicModelId | "other", number>(LOGIC_MODELS.map((m) => [m.id, 0]));
  for (const r of rows) {
    const raw = (r.model ?? "").trim().toLowerCase();
    const id = resolveModelId(raw) ?? MODEL_ID_VALUES.find((m) => raw.includes(m)) ?? (Object.entries(LEGACY_MODEL_ALIASES).find(([k]) => raw.includes(k))?.[1] ?? "other");
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  const out: { id: LogicModelId | "other"; name: string; calls: number }[] = LOGIC_MODELS.map((m) => ({ id: m.id, name: m.short, calls: counts.get(m.id) ?? 0 }));
  const other = counts.get("other") ?? 0;
  if (other) out.push({ id: "other", name: "Other", calls: other });
  return out;
}
