import { resolveModelId } from "@/config/logic-models";

/**
 * Centralized Pinned Model, Embedding, Voice & Pipeline Version Registry.
 * Single source of truth preventing silent floating-version behavioral drift.
 * Updating any version here requires running the 3x eval gate + simulation tests.
 */

export const PINNED_MODEL_REGISTRY = {
  registryVersion: "2026-12-21.1",
  chatModels: {
    swift: {
      id: "swift",
      label: "Logic Swift 1.0",
      pinnedPrimary: "openai/gpt-oss-20b",
      pinnedFallbacks: ["openai/gpt-oss-120b", "qwen/qwen3.8-27b"] as const,
      visionEngine: "qwen/qwen3.8-27b",
      maxOutputDefault: 4096,
      estInputUsdPer1M: 0.075,
      estOutputUsdPer1M: 0.3,
    },
    core: {
      id: "core",
      label: "Logic Core 1.0",
      pinnedPrimary: "openai/gpt-oss-20b",
      pinnedFallbacks: ["openai/gpt-oss-120b", "qwen/qwen3.8-27b"] as const,
      visionEngine: "qwen/qwen3.8-27b",
      maxOutputDefault: 4096,
      estInputUsdPer1M: 0.075,
      estOutputUsdPer1M: 0.3,
    },
    prism: {
      id: "prism",
      label: "Logic Prism 1.0",
      pinnedPrimary: "qwen/qwen3.8-27b",
      pinnedFallbacks: ["openai/gpt-oss-120b", "openai/gpt-oss-20b"] as const,
      visionEngine: "qwen/qwen3.8-27b",
      maxOutputDefault: 8192,
      estInputUsdPer1M: 0.29,
      estOutputUsdPer1M: 0.59,
    },
    forge: {
      id: "forge",
      label: "Logic Forge 1.0",
      pinnedPrimary: "openai/gpt-oss-120b",
      pinnedFallbacks: ["openai/gpt-oss-20b", "qwen/qwen3.8-27b"] as const,
      visionEngine: "qwen/qwen3.8-27b",
      maxOutputDefault: 8192,
      estInputUsdPer1M: 0.15,
      estOutputUsdPer1M: 0.6,
    },
    apex: {
      id: "apex",
      label: "Logic Apex 1.0",
      pinnedPrimary: "openai/gpt-oss-120b",
      pinnedFallbacks: ["qwen/qwen3.8-27b", "openai/gpt-oss-20b"] as const,
      visionEngine: "qwen/qwen3.8-27b",
      maxOutputDefault: 8192,
      estInputUsdPer1M: 0.15,
      estOutputUsdPer1M: 0.6,
    },
  },
  judgeModel: {
    pinnedModel: "openai/gpt-oss-20b",
    promptVersion: "judge-strict-2026-12-17",
    temperature: 0,
  },
  embedding: {
    modelId: "Xenova/nomic-embed-text-v1.5",
    dimensions: 768,
    quantized: true,
    chunkerVersion: "v2-table-markdown",
    rrfK: 60,
  },
  speech: {
    ttsModel: "canopylabs/orpheus-v1-english",
    ttsVoice: "hannah" as const,
    chunkMaxChars: 720,
    audioFormat: "wav",
  },
} as const;

export function estimateRequestCostUsd(modelId: string, tokensIn: number, tokensOut: number): number {
  const id = resolveModelId(modelId) ?? "swift";
  const m = PINNED_MODEL_REGISTRY.chatModels[id];
  const cost = (Math.max(0, tokensIn) / 1_000_000) * m.estInputUsdPer1M + (Math.max(0, tokensOut) / 1_000_000) * m.estOutputUsdPer1M;
  return Number(cost.toFixed(6));
}
