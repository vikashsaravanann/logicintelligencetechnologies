import { NextResponse } from "next/server";
import { MCP_SCOPES, SITE_ORIGIN } from "@/lib/mcp/auth";

export const dynamic = "force-dynamic";

const HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Cache-Control": "public, max-age=300",
};

export async function GET() {
  return NextResponse.json(
    {
      issuer: SITE_ORIGIN,
      authorization_endpoint: `${SITE_ORIGIN}/oauth/authorize`,
      token_endpoint: `${SITE_ORIGIN}/api/oauth/token`,
      registration_endpoint: `${SITE_ORIGIN}/api/oauth/register`,
      scopes_supported: [...MCP_SCOPES],
      response_types_supported: ["code"],
      grant_types_supported: ["authorization_code", "refresh_token"],
      code_challenge_methods_supported: ["S256"],
      token_endpoint_auth_methods_supported: ["none"],
      service_documentation: `${SITE_ORIGIN}/docs/mcp`,
    },
    { headers: HEADERS },
  );
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: HEADERS });
}
