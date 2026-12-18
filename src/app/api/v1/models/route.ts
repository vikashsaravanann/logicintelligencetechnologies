import { NextResponse } from "next/server";
import { LOGIC_MODELS } from "@/config/logic-models";
import { apiCorsOptions, withApiCors } from "@/lib/logic/api-cors";
import {
  LIT_API_RATE_CARDS,
  REFERENCE_FX_PAISE_PER_USD,
  REFERENCE_FX_UPDATED_AT,
  WEB_SEARCH_RETAIL_MICRO_USD,
  WEB_SEARCH_RETAIL_PAISE,
} from "@/lib/money/api-pricing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function listModels(req: Request) {
  const url = new URL(req.url);
  const queryId = url.searchParams.get("id")?.trim().toLowerCase();

  const models = LOGIC_MODELS.map((m) => {
    const rate = LIT_API_RATE_CARDS[m.id];
    return {
      id: m.label.toLowerCase().replace(/ /g, "-"),
      slug: m.id,
      display_name: m.label,
      object: "model",
      owned_by: "logic-intelligence-technologies",
      min_plan: m.minPlan,
      description: m.description,
      context_window: rate.contextWindow,
      capabilities: {
        streaming: true,
        vision: true,
        web_search: true,
        structured_tools: false,
        mcp: false,
        max_output_tokens: 8192,
      },
      pricing: {
        currency_reference: {
          fx_paise_per_usd: REFERENCE_FX_PAISE_PER_USD,
          fx_updated_at: REFERENCE_FX_UPDATED_AT,
        },
        per_1m_tokens: {
          input_micro_usd: rate.retailInputMicroUsdPer1M,
          cached_input_micro_usd: rate.retailCachedMicroUsdPer1M,
          output_micro_usd: rate.retailOutputMicroUsdPer1M,
          input_paise: rate.retailInputPaisePer1M,
          cached_input_paise: rate.retailCachedPaisePer1M,
          output_paise: rate.retailOutputPaisePer1M,
        },
        batch_discount_bps: rate.batchDiscountBps,
        web_search_per_call: {
          micro_usd: WEB_SEARCH_RETAIL_MICRO_USD,
          paise: WEB_SEARCH_RETAIL_PAISE,
        },
      },
    };
  });

  if (queryId) {
    const match = models.find((m) => m.id === queryId || m.slug === queryId);
    if (!match) {
      return NextResponse.json(
        { error: { type: "not_found_error", message: `Unknown model "${queryId}".` } },
        { status: 404 },
      );
    }
    return NextResponse.json(match, { headers: { "Cache-Control": "no-store" } });
  }

  return NextResponse.json({ object: "list", data: models }, { headers: { "Cache-Control": "no-store" } });
}

export async function GET(request: Request) {
  return withApiCors(request, await listModels(request), ["GET"]);
}

export function OPTIONS(request: Request) {
  return apiCorsOptions(request, ["GET"]);
}
