/**
 * Logic Super Intelligence model lineup. Shared by server and client (no secrets).
 * Each model runs on leading open models through LIT's Groq account, with a
 * fallback chain; the names are LIT's own.
 */
import type { LogicPlanId } from "@/config/logic-plans";

export type LogicModelId = "opus" | "cadence" | "symphony";

export type LogicModel = {
  id: LogicModelId;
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
};

export const LOGIC_MODELS: LogicModel[] = [
  {
    id: "opus",
    label: "Logic Opus 0.1",
    short: "Opus",
    description: "Fast, clear answers for everyday questions",
    minPlan: "included",
    engines: ["openai/gpt-oss-20b", "qwen/qwen3.6-27b", "openai/gpt-oss-120b"],
    visionEngine: "meta-llama/llama-4-scout-17b-16e-instruct",
    deep: false,
    effort: "low",
  },
  {
    id: "cadence",
    label: "Logic Cadence 0.1",
    short: "Cadence",
    description: "Stronger reasoning, writing and Tamil / Tanglish",
    minPlan: "plus",
    engines: ["openai/gpt-oss-120b", "qwen/qwen3.6-27b", "openai/gpt-oss-20b"],
    visionEngine: "meta-llama/llama-4-scout-17b-16e-instruct",
    deep: false,
    effort: "medium",
  },
  {
    id: "symphony",
    label: "Logic Symphony 0.1",
    short: "Symphony",
    description: "Deep research, coding and long documents",
    minPlan: "pro",
    engines: ["qwen/qwen3.8-27b", "openai/gpt-oss-120b", "qwen/qwen3.6-27b"],
    visionEngine: "meta-llama/llama-4-scout-17b-16e-instruct",
    deep: true,
    effort: "high",
  },
];

const RANK: Record<LogicPlanId, number> = { included: 0, plus: 1, pro: 2, max: 3, enterprise: 3 };

export function planRank(plan: LogicPlanId): number {
  return RANK[plan] ?? 0;
}

export function canUseModel(plan: LogicPlanId, model: LogicModelId): boolean {
  const m = logicModel(model);
  return planRank(plan) >= planRank(m.minPlan);
}

/** Pro, Max and Enterprise unlock Personal Intelligence, Task, Voice and Browser settings. */
export function hasProFeatures(plan: LogicPlanId): boolean {
  return planRank(plan) >= planRank("pro");
}

export function logicModel(id: string | null | undefined): LogicModel {
  return LOGIC_MODELS.find((m) => m.id === id) ?? LOGIC_MODELS[0];
}

/** Custom assistants allowed per plan. */
export function assistantLimit(plan: LogicPlanId): number {
  const r = planRank(plan);
  return r >= 2 ? 100 : r === 1 ? 5 : 1;
}
