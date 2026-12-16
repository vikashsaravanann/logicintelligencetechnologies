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
      resource: `${SITE_ORIGIN}/api/mcp`,
      authorization_servers: [SITE_ORIGIN],
      bearer_methods_supported: ["header"],
      scopes_supported: [...MCP_SCOPES],
      resource_name: "Logic Super Intelligence MCP Server",
      resource_documentation: `${SITE_ORIGIN}/docs/mcp`,
    },
    { headers: HEADERS },
  );
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: HEADERS });
}
