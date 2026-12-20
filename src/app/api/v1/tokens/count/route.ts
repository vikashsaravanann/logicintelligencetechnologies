import { NextResponse } from "next/server";
import { apiCorsOptions, withApiCors } from "@/lib/logic/api-cors";
import {
  REFERENCE_FX_PAISE_PER_USD,
  REFERENCE_FX_UPDATED_AT,
  computeApiUsageCost,
  estimatePromptTokens,
} from "@/lib/money/api-pricing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type TokenCountBody = {
  model?: unknown;
  messages?: unknown;
  system?: unknown;
  max_tokens?: unknown;
  cached_input_tokens?: unknown;
  web_search_count?: unknown;
  batch?: unknown;
};

function extractText(messages: unknown, system: unknown): string {
  const parts: string[] = [];
  if (typeof system === "string") parts.push(system);
  if (Array.isArray(messages)) {
    for (const msg of messages) {
      if (msg && typeof msg === "object" && "content" in msg) {
        const content = (msg as { content: unknown }).content;
        if (typeof content === "string") {
          parts.push(content);
        } else if (Array.isArray(content)) {
          for (const block of content) {
            if (block && typeof block === "object" && "text" in block && typeof (block as { text: unknown }).text === "string") {
              parts.push((block as { text: string }).text);
            }
          }
        }
      }
    }
  }
  return parts.join("\n");
}

export async function POST(request: Request) {
  let body: TokenCountBody;
  try {
    body = (await request.json()) as TokenCountBody;
  } catch {
    return withApiCors(
      request,
      NextResponse.json({ error: { type: "invalid_request_error", message: "Invalid JSON body." } }, { status: 400 }),
      ["POST"],
    );
  }

  const model = typeof body.model === "string" && body.model.trim() ? body.model.trim() : "logic-swift-1.0";
  const promptText = extractText(body.messages, body.system);
  const promptTokens = estimatePromptTokens(promptText);
  const estimatedOutputTokens =
    typeof body.max_tokens === "number" && Number.isInteger(body.max_tokens) && body.max_tokens >= 0
      ? body.max_tokens
      : 0;
  const cachedInputTokens =
    typeof body.cached_input_tokens === "number" && Number.isInteger(body.cached_input_tokens)
      ? body.cached_input_tokens
      : 0;
  const webSearchCount =
    typeof body.web_search_count === "number" && Number.isInteger(body.web_search_count)
      ? body.web_search_count
      : 0;

  const cost = computeApiUsageCost({
    model,
    promptTokens,
    cachedInputTokens,
    completionTokens: estimatedOutputTokens,
    webSearchCount,
    isBatch: Boolean(body.batch),
  });

  if (!cost.ok) {
    return withApiCors(
      request,
      NextResponse.json(
        { error: { type: "invalid_request_error", code: cost.error.code, message: cost.error.message } },
        { status: 400 },
      ),
      ["POST"],
    );
  }

  return withApiCors(
    request,
    NextResponse.json(
      {
        object: "token_count_estimate",
        model: cost.value.apiId,
        input_tokens: promptTokens,
        cached_input_tokens: cost.value.cachedInputTokens,
        estimated_output_tokens: cost.value.completionTokens,
        web_search_count: cost.value.webSearchCount,
        is_batch: cost.value.isBatch,
        estimated_cost: {
          retail_micro_usd: cost.value.retailCostMicroUsd,
          retail_paise: cost.value.retailCostPaise,
          fx_paise_per_usd: REFERENCE_FX_PAISE_PER_USD,
          fx_updated_at: REFERENCE_FX_UPDATED_AT,
        },
      },
      { headers: { "Cache-Control": "no-store" } },
    ),
    ["POST"],
  );
}

export function OPTIONS(request: Request) {
  return apiCorsOptions(request, ["POST"]);
}
