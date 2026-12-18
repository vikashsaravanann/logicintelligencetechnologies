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

import type { LogicModelId } from "@/config/logic-models";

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

export const WEB_SEARCH_RETAIL_MICRO_USD = 12_000 as const; // $0.012 / search ($12 / 1,000)
export const WEB_SEARCH_RETAIL_PAISE = 110 as const; // ₹1.10 / search

export const AUDIO_STT_RETAIL_MICRO_USD_PER_HOUR = 120_000 as const; // $0.12 / hour
export const AUDIO_STT_BASE_MICRO_USD_PER_HOUR = 40_000 as const; // $0.04 / hour (Groq Whisper)
export const AUDIO_STT_RETAIL_PAISE_PER_HOUR = 1110 as const; // ₹11.10 / hour

export const LIT_API_RATE_CARDS: Readonly<Record<LogicModelId, ApiModelRateCard>> = Object.freeze({
  opus: Object.freeze({
    id: "opus",
    apiId: "logic-opus-0.1",
    displayName: "Logic Opus 0.1",
    upstreamGroqModel: "openai/gpt-oss-20b",
    contextWindow: 131_072,
    groqBaseInputMicroUsdPer1M: 170_000,
    groqBaseCachedMicroUsdPer1M: 85_000,
    groqBaseOutputMicroUsdPer1M: 360_000,
    retailInputMicroUsdPer1M: 450_000, // $0.45
    retailCachedMicroUsdPer1M: 220_000, // $0.22
    retailOutputMicroUsdPer1M: 950_000, // $0.95
    retailInputPaisePer1M: 4200, // ₹42
    retailCachedPaisePer1M: 2000, // ₹20
    retailOutputPaisePer1M: 8800, // ₹88
    batchDiscountBps: 4000,
  }),
  cadence: Object.freeze({
    id: "cadence",
    apiId: "logic-cadence-0.1",
    displayName: "Logic Cadence 0.1",
    upstreamGroqModel: "openai/gpt-oss-120b",
    contextWindow: 131_072,
    groqBaseInputMicroUsdPer1M: 330_000,
    groqBaseCachedMicroUsdPer1M: 165_000,
    groqBaseOutputMicroUsdPer1M: 710_000,
    retailInputMicroUsdPer1M: 850_000, // $0.85
    retailCachedMicroUsdPer1M: 420_000, // $0.42
    retailOutputMicroUsdPer1M: 2_100_000, // $2.10
    retailInputPaisePer1M: 7900, // ₹79
    retailCachedPaisePer1M: 3900, // ₹39
    retailOutputPaisePer1M: 19_400, // ₹194
    batchDiscountBps: 4000,
  }),
  symphony: Object.freeze({
    id: "symphony",
    apiId: "logic-symphony-0.1",
    displayName: "Logic Symphony 0.1",
    upstreamGroqModel: "openai/gpt-oss-120b",
    contextWindow: 131_072,
    groqBaseInputMicroUsdPer1M: 330_000,
    groqBaseCachedMicroUsdPer1M: 165_000,
    groqBaseOutputMicroUsdPer1M: 710_000,
    retailInputMicroUsdPer1M: 1_200_000, // $1.20
    retailCachedMicroUsdPer1M: 600_000, // $0.60
    retailOutputMicroUsdPer1M: 3_200_000, // $3.20
    retailInputPaisePer1M: 11_100, // ₹111
    retailCachedPaisePer1M: 5500, // ₹55
    retailOutputPaisePer1M: 29_600, // ₹296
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
  const key = model.trim().toLowerCase();
  if (key === "opus" || key === "logic-opus-0.1" || key === "logic opus 0.1") {
    return LIT_API_RATE_CARDS.opus;
  }
  if (key === "cadence" || key === "logic-cadence-0.1" || key === "logic cadence 0.1") {
    return LIT_API_RATE_CARDS.cadence;
  }
  if (key === "symphony" || key === "logic-symphony-0.1" || key === "logic symphony 0.1") {
    return LIT_API_RATE_CARDS.symphony;
  }
  return null;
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
      LIT_API_RATE_CARDS.opus,
      LIT_API_RATE_CARDS.cadence,
      LIT_API_RATE_CARDS.symphony,
    ]),
  });
}
