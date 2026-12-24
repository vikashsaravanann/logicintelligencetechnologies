import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { authenticateDeveloperBearer, unauthorizedMcpHeaders } from "@/lib/mcp/auth";
import { createLogicMcpServer } from "@/lib/mcp/server";
import { checkPersonRateLimit, rateLimitHeaders } from "@/lib/ai/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, Mcp-Session-Id, MCP-Protocol-Version, Accept",
  "Access-Control-Expose-Headers": "Mcp-Session-Id, MCP-Protocol-Version, WWW-Authenticate",
  "X-Accel-Buffering": "no",
  "Cache-Control": "no-cache, no-transform",
};

function mergeHeaders(res: Response, extra: Record<string, string>): Response {
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(extra)) {
    headers.set(k, v);
  }
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}

async function handleMcpRequest(req: Request): Promise<Response> {
  try {
    const auth = await authenticateDeveloperBearer(req.headers.get("authorization"));
    if (!auth) {
      return new Response(
        JSON.stringify({
          jsonrpc: "2.0",
          error: {
            code: -32001,
            message:
              "Unauthorized. Complete OAuth 2.1 authorization or pass `Authorization: Bearer lsi_live_...` from /console.",
          },
          id: null,
        }),
        {
          status: 401,
          headers: {
            "Content-Type": "application/json",
            ...CORS_HEADERS,
            ...unauthorizedMcpHeaders(),
          },
        },
      );
    }

    if (!auth.quota.quotaStoreAvailable) {
      return new Response(
        JSON.stringify({
          jsonrpc: "2.0",
          error: { code: -32003, message: "Usage protection is temporarily unavailable." },
          id: null,
        }),
        { status: 503, headers: { "Content-Type": "application/json", ...CORS_HEADERS } },
      );
    }

    const rl = await checkPersonRateLimit(auth.quota.unlimited, `mcp:user:${auth.userId}`, 60, 60_000);
    if (!rl.allowed) {
      return new Response(
        JSON.stringify({
          jsonrpc: "2.0",
          error: { code: -32002, message: "MCP rate limit exceeded (60 requests/min)." },
          id: null,
        }),
        {
          status: 429,
          headers: {
            "Content-Type": "application/json",
            ...CORS_HEADERS,
            ...rateLimitHeaders(rl),
          },
        },
      );
    }

    const server = createLogicMcpServer(auth);
    const transport = new WebStandardStreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true,
    });

    try {
      await server.connect(transport);
      const response = await transport.handleRequest(req, {
        authInfo: {
          token: auth.authKind,
          clientId: auth.userId,
          scopes: auth.scopes,
        },
      });
      return mergeHeaders(response, { ...CORS_HEADERS, ...rateLimitHeaders(rl) });
    } finally {
      await server.close().catch(() => {});
    }
  } catch (err) {
    return new Response(
      JSON.stringify({
        jsonrpc: "2.0",
        error: {
          code: -32603,
          message: err instanceof Error ? err.message : "Internal MCP server error",
        },
        id: null,
      }),
      {
        status: 500,
        headers: {
          "Content-Type": "application/json",
          ...CORS_HEADERS,
        },
      },
    );
  }
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(req: Request) {
  return handleMcpRequest(req);
}

export async function GET(req: Request) {
  return handleMcpRequest(req);
}

export async function DELETE(req: Request) {
  return handleMcpRequest(req);
}
