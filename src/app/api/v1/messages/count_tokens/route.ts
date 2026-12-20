import { NextResponse } from "next/server";
import { z } from "zod";
import { authenticateDeveloperRequest } from "@/lib/mcp/auth";

const estimateTokens = (txt: string) => Math.max(1, Math.ceil(txt.length / 4));

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CountBody = z.object({
  model: z.string().max(50).default("logic-swift-1.0"),
  system: z.string().max(40_000).optional(),
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.union([
          z.string().max(120_000),
          z.array(z.object({ type: z.string(), text: z.string().max(120_000).optional() })).max(16),
        ]),
      }),
    )
    .min(1)
    .max(100),
  tools: z.array(z.unknown()).max(32).optional(),
});

export async function POST(req: Request) {
  const auth = await authenticateDeveloperRequest(req);
  if (!auth) {
    return NextResponse.json(
      { error: { type: "authentication_error", message: "Missing or invalid Bearer key / OAuth token." } },
      { status: 401 },
    );
  }

  const parsed = CountBody.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { type: "invalid_request_error", message: parsed.error.issues[0]?.message ?? "Invalid body" } },
      { status: 400 },
    );
  }

  const systemTokens = parsed.data.system ? estimateTokens(parsed.data.system) : 0;
  const toolsTokens = parsed.data.tools ? estimateTokens(JSON.stringify(parsed.data.tools)) : 0;
  const messagesTokens = parsed.data.messages.reduce((acc, m) => {
    const txt =
      typeof m.content === "string"
        ? m.content
        : m.content.map((c) => c.text ?? "").join("\n");
    return acc + estimateTokens(txt) + 4;
  }, 0);

  return NextResponse.json(
    {
      model: parsed.data.model,
      input_tokens: systemTokens + toolsTokens + messagesTokens,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
