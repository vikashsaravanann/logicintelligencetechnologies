import { NextResponse } from "next/server";
import { apiCorsOptions, withApiCors } from "@/lib/logic/api-cors";
import { looksLikeApiKey } from "@/lib/logic/api-keys";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function extractBearer(request: Request): string {
  const auth = request.headers.get("authorization") ?? "";
  return auth.toLowerCase().startsWith("bearer ") ? auth.slice(7).trim() : "";
}

async function handleNotFound(request: Request, id: string, methods: string[]) {
  if (!looksLikeApiKey(extractBearer(request))) {
    return withApiCors(
      request,
      NextResponse.json(
        { error: { type: "authentication_error", message: "Provide a valid lsi_live_ Bearer API key." } },
        { status: 401 },
      ),
      methods,
    );
  }
  return withApiCors(
    request,
    NextResponse.json(
      { error: { type: "not_found_error", message: `Batch "${id}" was not found.` } },
      { status: 404 },
    ),
    methods,
  );
}

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return handleNotFound(request, id, ["GET", "DELETE"]);
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return handleNotFound(request, id, ["GET", "DELETE"]);
}

export function OPTIONS(request: Request) {
  return apiCorsOptions(request, ["GET", "DELETE"]);
}
