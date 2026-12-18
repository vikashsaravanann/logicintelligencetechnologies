import { NextResponse } from "next/server";
import { apiCorsOptions, withApiCors } from "@/lib/logic/api-cors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const response = NextResponse.json(
    {
      object: "api_status",
      status: "ok",
      service: "logic-intelligence-technologies-api",
      version: "v1",
    },
    { headers: { "Cache-Control": "no-store" } },
  );
  return withApiCors(request, response, ["GET"]);
}

export function OPTIONS(request: Request) {
  return apiCorsOptions(request, ["GET"]);
}
