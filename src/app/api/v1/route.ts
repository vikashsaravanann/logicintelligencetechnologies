import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const CORS_HEADERS = {
  "Access-Control-Allow-Headers": "Authorization, Content-Type, Accept",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Max-Age": "600",
  "Cache-Control": "no-store",
} as const;

export function GET() {
  return NextResponse.json(
    {
      object: "gateway",
      status: "ok",
      service: "Logic Intelligence Technologies API",
      version: "v1",
      models: "/v1/models",
      chat_completions: "/v1/chat/completions",
      documentation: "https://docs.logicintelligencetechnologies.in",
    },
    { headers: CORS_HEADERS },
  );
}

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}
