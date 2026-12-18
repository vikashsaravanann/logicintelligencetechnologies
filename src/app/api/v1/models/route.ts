import { NextResponse } from "next/server";
import { LOGIC_MODELS } from "@/config/logic-models";
import { apiCorsOptions, withApiCors } from "@/lib/logic/api-cors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function listModels(req: Request) {
  const url = new URL(req.url);
  const queryId = url.searchParams.get("id")?.trim().toLowerCase();

  const models = LOGIC_MODELS.map((m) => ({
    id: m.label.toLowerCase().replace(/ /g, "-"),
    slug: m.id,
    display_name: m.label,
    object: "model",
    owned_by: "logic-intelligence-technologies",
    min_plan: m.minPlan,
    description: m.description,
    capabilities: {
      streaming: true,
      vision: true,
      web_search: true,
      structured_tools: false,
      mcp: false,
      max_output_tokens: 8192,
    },
  }));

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
