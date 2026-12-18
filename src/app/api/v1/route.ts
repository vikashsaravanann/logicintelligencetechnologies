import { NextResponse } from "next/server";
import { apiCorsOptions, withApiCors } from "@/lib/logic/api-cors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: Request) {
  const response = NextResponse.json(
    {
      object: "gateway",
      status: "ok",
      service: "Logic Intelligence Technologies API",
      version: "v1",
      models: "/v1/models",
      chat_completions: "/v1/chat/completions",
      documentation: "https://docs.logicintelligencetechnologies.in",
    },
    { headers: { "Cache-Control": "no-store" } },
  );
  return withApiCors(request, response, ["GET"]);
}

export function OPTIONS(request: Request) {
  return apiCorsOptions(request, ["GET"]);
}
