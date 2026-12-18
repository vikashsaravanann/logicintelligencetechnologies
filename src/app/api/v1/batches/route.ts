import { NextResponse } from "next/server";
import { apiCorsOptions, withApiCors } from "@/lib/logic/api-cors";
import { looksLikeApiKey } from "@/lib/logic/api-keys";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function extractBearer(request: Request): string {
  const auth = request.headers.get("authorization") ?? "";
  return auth.toLowerCase().startsWith("bearer ") ? auth.slice(7).trim() : "";
}

export async function GET(request: Request) {
  const key = extractBearer(request);
  if (!looksLikeApiKey(key)) {
    return withApiCors(
      request,
      NextResponse.json(
        { error: { type: "authentication_error", message: "Provide a valid lsi_live_ Bearer API key." } },
        { status: 401 },
      ),
      ["GET", "POST"],
    );
  }
  return withApiCors(
    request,
    NextResponse.json(
      { object: "list", data: [], discount_bps: 4000, note: "Batch jobs run asynchronously with a 40% retail discount." },
      { headers: { "Cache-Control": "no-store" } },
    ),
    ["GET", "POST"],
  );
}

export async function POST(request: Request) {
  const key = extractBearer(request);
  if (!looksLikeApiKey(key)) {
    return withApiCors(
      request,
      NextResponse.json(
        { error: { type: "authentication_error", message: "Provide a valid lsi_live_ Bearer API key." } },
        { status: 401 },
      ),
      ["GET", "POST"],
    );
  }
  let body: { input_file_id?: unknown; endpoint?: unknown; completion_window?: unknown };
  try {
    body = await request.json();
  } catch {
    return withApiCors(
      request,
      NextResponse.json({ error: { type: "invalid_request_error", message: "Invalid JSON body." } }, { status: 400 }),
      ["GET", "POST"],
    );
  }

  if (typeof body.input_file_id !== "string" || !body.input_file_id.trim()) {
    return withApiCors(
      request,
      NextResponse.json(
        { error: { type: "invalid_request_error", message: "input_file_id is required." } },
        { status: 400 },
      ),
      ["GET", "POST"],
    );
  }

  return withApiCors(
    request,
    NextResponse.json(
      {
        error: {
          type: "service_unavailable_error",
          message: "Async batch queue worker is not configured in this environment. Use /v1/chat/completions for live requests.",
        },
      },
      { status: 503 },
    ),
    ["GET", "POST"],
  );
}

export function OPTIONS(request: Request) {
  return apiCorsOptions(request, ["GET", "POST"]);
}
