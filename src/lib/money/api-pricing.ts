/**
 * Pure Integer Minor-Unit API Pricing Engine (Groq-backed LIT API Gateway)
 *
 * Invariants (CLAUDE.md §3):
 * - Zero floating-point currency math: ALL prices and totals are exact integer
 *   micro-USD (1 USD = 1_000_000 micro-USD) or integer paise (1 INR = 100 paise).
 * - Zero side effects, zero mutations (Readonly<T> inputs & outputs).
 * - Malformed, negative, non-finite, or unknown inputs return typed MoneyResult<T>
 *   failures instead of silent zero defaults.
 *
 * Reference FX: $1 = ₹92.39 (9239 paise per USD), updated 2026-12-18T00:02:31Z.
 */

import { resolveModelId, type LogicModelId } from "@/config/logic-models";

export type MoneyErrorCode =
  | "UNKNOWN_MODEL"
  | "INVALID_TOKEN_COUNT"
  | "INVALID_QUANTITY"
  | "INVALID_FX_RATE"
  | "CACHED_EXCEEDS_INPUT";

export type MoneyError = Readonly<{
  code: MoneyErrorCode;
  message: string;
}>;

export type MoneyResult<T> =
  | Readonly<{ ok: true; value: Readonly<T> }>
  | Readonly<{ ok: false; error: MoneyError }>;

export interface ApiModelRateCard {
  readonly id: LogicModelId;
  readonly apiId: string;
  readonly displayName: string;
  readonly upstreamGroqModel: string;
  readonly contextWindow: number;
  /** Upstream Groq cost per 1M tokens in micro-USD (1 USD = 1_000_000). */
  readonly groqBaseInputMicroUsdPer1M: number;
  readonly groqBaseCachedMicroUsdPer1M: number;
  readonly groqBaseOutputMicroUsdPer1M: number;
  /** LIT retail price per 1M tokens in micro-USD. */
  readonly retailInputMicroUsdPer1M: number;
  readonly retailCachedMicroUsdPer1M: number;
  readonly retailOutputMicroUsdPer1M: number;
  /** LIT retail price per 1M tokens in integer paise (₹1 = 100 paise). */
  readonly retailInputPaisePer1M: number;
  readonly retailCachedPaisePer1M: number;
  readonly retailOutputPaisePer1M: number;
  /** Batch API discount in basis points (4000 = 40% off LIT retail). */
  readonly batchDiscountBps: number;
}

export const REFERENCE_FX_PAISE_PER_USD = 9239 as const;
export const REFERENCE_FX_UPDATED_AT = "2026-12-18T00:02:31Z" as const;

export const WEB_SEARCH_RETAIL_MICRO_USD = 12_000 as const; // $0.012 / search
export const WEB_SEARCH_RETAIL_PAISE = 111 as const; // ₹1.11 / search

export const AUDIO_STT_RETAIL_MICRO_USD_PER_HOUR = 120_000 as const; // $0.12 / hour
export const AUDIO_STT_BASE_MICRO_USD_PER_HOUR = 40_000 as const; // $0.04 / hour (Groq Whisper)
export const AUDIO_STT_RETAIL_PAISE_PER_HOUR = 1109 as const; // ₹11.09 / hour

export const LIT_API_RATE_CARDS: Readonly<Record<LogicModelId, ApiModelRateCard>> = Object.freeze({
  swift: Object.freeze({
    id: "swift",
    apiId: "logic-swift-1.0",
    displayName: "Logic Swift 1.0",
    upstreamGroqModel: "openai/gpt-oss-20b",
    contextWindow: 131_072,
    groqBaseInputMicroUsdPer1M: 75000,
    groqBaseCachedMicroUsdPer1M: 37500,
    groqBaseOutputMicroUsdPer1M: 300000,
    retailInputMicroUsdPer1M: 350000, // $0.35
    retailCachedMicroUsdPer1M: 180000, // $0.18
    retailOutputMicroUsdPer1M: 750000, // $0.75
    retailInputPaisePer1M: 3234,
    retailCachedPaisePer1M: 1663,
    retailOutputPaisePer1M: 6929,
    batchDiscountBps: 4000,
  }),
  core: Object.freeze({
    id: "core",
    apiId: "logic-core-1.0",
    displayName: "Logic Core 1.0",
    upstreamGroqModel: "openai/gpt-oss-20b",
    contextWindow: 131_072,
    groqBaseInputMicroUsdPer1M: 75000,
    groqBaseCachedMicroUsdPer1M: 37500,
    groqBaseOutputMicroUsdPer1M: 300000,
    retailInputMicroUsdPer1M: 550000, // $0.55
    retailCachedMicroUsdPer1M: 280000, // $0.28
    retailOutputMicroUsdPer1M: 1250000, // $1.25
    retailInputPaisePer1M: 5081,
    retailCachedPaisePer1M: 2587,
    retailOutputPaisePer1M: 11549,
    batchDiscountBps: 4000,
  }),
  prism: Object.freeze({
    id: "prism",
    apiId: "logic-prism-1.0",
    displayName: "Logic Prism 1.0",
    upstreamGroqModel: "qwen/qwen3.8-27b",
    contextWindow: 131_072,
    groqBaseInputMicroUsdPer1M: 290000,
    groqBaseCachedMicroUsdPer1M: 145000,
    groqBaseOutputMicroUsdPer1M: 590000,
    retailInputMicroUsdPer1M: 1400000, // $1.4
    retailCachedMicroUsdPer1M: 700000, // $0.7
    retailOutputMicroUsdPer1M: 6500000, // $6.5
    retailInputPaisePer1M: 12935,
    retailCachedPaisePer1M: 6467,
    retailOutputPaisePer1M: 60054,
    batchDiscountBps: 4000,
  }),
  forge: Object.freeze({
    id: "forge",
    apiId: "logic-forge-1.0",
    displayName: "Logic Forge 1.0",
    upstreamGroqModel: "openai/gpt-oss-120b",
    contextWindow: 131_072,
    groqBaseInputMicroUsdPer1M: 150000,
    groqBaseCachedMicroUsdPer1M: 75000,
    groqBaseOutputMicroUsdPer1M: 600000,
    retailInputMicroUsdPer1M: 850000, // $0.85
    retailCachedMicroUsdPer1M: 420000, // $0.42
    retailOutputMicroUsdPer1M: 2100000, // $2.1
    retailInputPaisePer1M: 7853,
    retailCachedPaisePer1M: 3880,
    retailOutputPaisePer1M: 19402,
    batchDiscountBps: 4000,
  }),
  apex: Object.freeze({
    id: "apex",
    apiId: "logic-apex-1.0",
    displayName: "Logic Apex 1.0",
    upstreamGroqModel: "openai/gpt-oss-120b",
    contextWindow: 131_072,
    groqBaseInputMicroUsdPer1M: 150000,
    groqBaseCachedMicroUsdPer1M: 75000,
    groqBaseOutputMicroUsdPer1M: 600000,
    retailInputMicroUsdPer1M: 1250000, // $1.25
    retailCachedMicroUsdPer1M: 620000, // $0.62
    retailOutputMicroUsdPer1M: 3400000, // $3.4
    retailInputPaisePer1M: 11549,
    retailCachedPaisePer1M: 5728,
    retailOutputPaisePer1M: 31413,
    batchDiscountBps: 4000,
  }),
});

export interface UsageCostInput {
  readonly model: string;
  readonly promptTokens: number;
  readonly cachedInputTokens?: number;
  readonly completionTokens: number;
  readonly webSearchCount?: number;
  readonly isBatch?: boolean;
}

export interface UsageCostBreakdown {
  readonly modelId: LogicModelId;
  readonly apiId: string;
  readonly billableInputTokens: number;
  readonly cachedInputTokens: number;
  readonly completionTokens: number;
  readonly webSearchCount: number;
  readonly isBatch: boolean;
  readonly retailCostMicroUsd: number;
  readonly retailCostPaise: number;
  readonly upstreamCostMicroUsd: number;
}

function fail<T>(code: MoneyErrorCode, message: string): MoneyResult<T> {
  return Object.freeze({ ok: false, error: Object.freeze({ code, message }) });
}

function isNonNegativeSafeInteger(v: number): boolean {
  return typeof v === "number" && Number.isFinite(v) && Number.isInteger(v) && v >= 0 && v <= Number.MAX_SAFE_INTEGER;
}

const ZERO = BigInt(0);
const ONE = BigInt(1);
const FIVE_THOUSAND = BigInt(5_000);
const TEN_THOUSAND = BigInt(10_000);
const ONE_MILLION = BigInt(1_000_000);
const SECONDS_PER_HOUR = BigInt(3_600);

function ceilDiv(numerator: bigint, denominator: bigint): bigint {
  if (numerator <= ZERO) return ZERO;
  return (numerator + denominator - ONE) / denominator;
}

export function resolveRateCard(model: string): ApiModelRateCard | null {
  const id = resolveModelId(model);
  return id ? LIT_API_RATE_CARDS[id] : null;
}

/**
 * Deterministic token & retail cost calculator using BigInt ceil division
 * so sub-paisa micro-charges never silently drift to float errors.
 */
export function computeApiUsageCost(input: Readonly<UsageCostInput>): MoneyResult<UsageCostBreakdown> {
  const card = resolveRateCard(input.model);
  if (!card) {
    return fail("UNKNOWN_MODEL", `Unknown LIT model "${input.model}".`);
  }

  const promptTokens = input.promptTokens;
  const cachedInputTokens = input.cachedInputTokens ?? 0;
  const completionTokens = input.completionTokens;
  const webSearchCount = input.webSearchCount ?? 0;
  const isBatch = Boolean(input.isBatch);

  if (
    !isNonNegativeSafeInteger(promptTokens) ||
    !isNonNegativeSafeInteger(cachedInputTokens) ||
    !isNonNegativeSafeInteger(completionTokens)
  ) {
    return fail("INVALID_TOKEN_COUNT", "Token counts must be non-negative safe integers.");
  }

  if (!isNonNegativeSafeInteger(webSearchCount)) {
    return fail("INVALID_QUANTITY", "Web search count must be a non-negative safe integer.");
  }

  if (cachedInputTokens > promptTokens) {
    return fail("CACHED_EXCEEDS_INPUT", "Cached input tokens cannot exceed prompt tokens.");
  }

  const uncachedTokens = promptTokens - cachedInputTokens;
  const discountFactor = isBatch ? BigInt(10_000 - card.batchDiscountBps) : TEN_THOUSAND;
  const upstreamDiscountFactor = isBatch ? FIVE_THOUSAND : TEN_THOUSAND; // Groq Batch = 50% off base

  const rawRetailMicroUsd =
    BigInt(uncachedTokens) * BigInt(card.retailInputMicroUsdPer1M) +
    BigInt(cachedInputTokens) * BigInt(card.retailCachedMicroUsdPer1M) +
    BigInt(completionTokens) * BigInt(card.retailOutputMicroUsdPer1M);

  const discountedRetailMicroUsd = ceilDiv(rawRetailMicroUsd * discountFactor, ONE_MILLION * TEN_THOUSAND);
  const webSearchMicroUsd = BigInt(webSearchCount) * BigInt(WEB_SEARCH_RETAIL_MICRO_USD);
  const totalRetailMicroUsd = discountedRetailMicroUsd + webSearchMicroUsd;

  const rawRetailPaise =
    BigInt(uncachedTokens) * BigInt(card.retailInputPaisePer1M) +
    BigInt(cachedInputTokens) * BigInt(card.retailCachedPaisePer1M) +
    BigInt(completionTokens) * BigInt(card.retailOutputPaisePer1M);

  const discountedRetailPaise = ceilDiv(rawRetailPaise * discountFactor, ONE_MILLION * TEN_THOUSAND);
  const webSearchPaise = BigInt(webSearchCount) * BigInt(WEB_SEARCH_RETAIL_PAISE);
  const totalRetailPaise = discountedRetailPaise + webSearchPaise;

  const rawUpstreamMicroUsd =
    BigInt(uncachedTokens) * BigInt(card.groqBaseInputMicroUsdPer1M) +
    BigInt(cachedInputTokens) * BigInt(card.groqBaseCachedMicroUsdPer1M) +
    BigInt(completionTokens) * BigInt(card.groqBaseOutputMicroUsdPer1M);
  const totalUpstreamMicroUsd = ceilDiv(rawUpstreamMicroUsd * upstreamDiscountFactor, ONE_MILLION * TEN_THOUSAND);

  return Object.freeze({
    ok: true,
    value: Object.freeze({
      modelId: card.id,
      apiId: card.apiId,
      billableInputTokens: uncachedTokens,
      cachedInputTokens,
      completionTokens,
      webSearchCount,
      isBatch,
      retailCostMicroUsd: Number(totalRetailMicroUsd),
      retailCostPaise: Number(totalRetailPaise),
      upstreamCostMicroUsd: Number(totalUpstreamMicroUsd),
    }),
  });
}

export function computeAudioSttCost(audioSeconds: number): MoneyResult<{
  readonly audioSeconds: number;
  readonly retailCostMicroUsd: number;
  readonly retailCostPaise: number;
  readonly upstreamCostMicroUsd: number;
}> {
  if (!isNonNegativeSafeInteger(audioSeconds)) {
    return fail("INVALID_QUANTITY", "Audio duration must be a non-negative integer number of seconds.");
  }
  const secs = BigInt(audioSeconds);
  return Object.freeze({
    ok: true,
    value: Object.freeze({
      audioSeconds,
      retailCostMicroUsd: Number(ceilDiv(secs * BigInt(AUDIO_STT_RETAIL_MICRO_USD_PER_HOUR), SECONDS_PER_HOUR)),
      retailCostPaise: Number(ceilDiv(secs * BigInt(AUDIO_STT_RETAIL_PAISE_PER_HOUR), SECONDS_PER_HOUR)),
      upstreamCostMicroUsd: Number(ceilDiv(secs * BigInt(AUDIO_STT_BASE_MICRO_USD_PER_HOUR), SECONDS_PER_HOUR)),
    }),
  });
}

/** Deterministic heuristic token estimator (~4 chars per token, ceil) for pre-flight quotes. */
export function estimatePromptTokens(text: string): number {
  const normalized = text.trim();
  if (!normalized) return 0;
  return Math.max(1, Math.ceil(normalized.length / 4));
}

export function getRateCardSnapshot() {
  return Object.freeze({
    fx_currency_pair: "USD_INR",
    fx_paise_per_usd: REFERENCE_FX_PAISE_PER_USD,
    fx_updated_at: REFERENCE_FX_UPDATED_AT,
    web_search: Object.freeze({
      retail_micro_usd: WEB_SEARCH_RETAIL_MICRO_USD,
      retail_paise: WEB_SEARCH_RETAIL_PAISE,
    }),
    audio_stt: Object.freeze({
      retail_micro_usd_per_hour: AUDIO_STT_RETAIL_MICRO_USD_PER_HOUR,
      retail_paise_per_hour: AUDIO_STT_RETAIL_PAISE_PER_HOUR,
    }),
    models: Object.freeze([
      LIT_API_RATE_CARDS.swift,
      LIT_API_RATE_CARDS.core,
      LIT_API_RATE_CARDS.prism,
      LIT_API_RATE_CARDS.forge,
      LIT_API_RATE_CARDS.apex,
    ]),
  });
}
