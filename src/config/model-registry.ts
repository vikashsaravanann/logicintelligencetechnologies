/**
 * Centralized Pinned Model, Embedding, Voice & Pipeline Version Registry.
 * Single source of truth preventing silent floating-version behavioral drift.
 * Updating any version here requires running the 3x eval gate + simulation tests.
 */

export const PINNED_MODEL_REGISTRY = {
  registryVersion: "2026-12-17.1",
  chatModels: {
    opus: {
      id: "opus",
      label: "Logic Opus 0.1",
      pinnedPrimary: "openai/gpt-oss-20b",
      pinnedFallbacks: ["qwen/qwen3.6-27b", "openai/gpt-oss-120b"] as const,
      visionEngine: "qwen/qwen3.8-27b",
      maxOutputDefault: 4096,
      estInputUsdPer1M: 0.08,
      estOutputUsdPer1M: 0.30,
    },
    cadence: {
      id: "cadence",
      label: "Logic Cadence 0.1",
      pinnedPrimary: "openai/gpt-oss-120b",
      pinnedFallbacks: ["qwen/qwen3.6-27b", "openai/gpt-oss-20b"] as const,
      visionEngine: "qwen/qwen3.8-27b",
      maxOutputDefault: 4096,
      estInputUsdPer1M: 0.15,
      estOutputUsdPer1M: 0.60,
    },
    symphony: {
      id: "symphony",
      label: "Logic Symphony 0.1",
      pinnedPrimary: "qwen/qwen3.8-27b",
      pinnedFallbacks: ["openai/gpt-oss-120b", "qwen/qwen3.6-27b"] as const,
      visionEngine: "qwen/qwen3.8-27b",
      maxOutputDefault: 8192,
      estInputUsdPer1M: 0.25,
      estOutputUsdPer1M: 0.90,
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

export function estimateRequestCostUsd(modelId: "opus" | "cadence" | "symphony", tokensIn: number, tokensOut: number): number {
  const m = PINNED_MODEL_REGISTRY.chatModels[modelId] ?? PINNED_MODEL_REGISTRY.chatModels.opus;
  const cost = (Math.max(0, tokensIn) / 1_000_000) * m.estInputUsdPer1M + (Math.max(0, tokensOut) / 1_000_000) * m.estOutputUsdPer1M;
  return Number(cost.toFixed(6));
}
