import { NextResponse } from "next/server";
import { z } from "zod";
import { authenticateDeveloperRequest, hasDeveloperScope, recordDeveloperUsage } from "@/lib/mcp/auth";
import { checkPersonRateLimit, rateLimitHeaders } from "@/lib/ai/rate-limit";

import { estimateTokens } from "@/lib/logic/token-estimate";
import { splitUsage, type EngineUsage } from "@/lib/logic/usage-split";
import { LOGIC_MODELS, canUseModel, type LogicModelId, LEGACY_MODEL_ALIASES } from "@/config/logic-models";
import { buildSystemPrompt, db, loadSettings, recordSessionUse, resetLabel } from "@/lib/logic/server";
import { ProviderError, streamReply, type ChatTurn } from "@/lib/logic/providers";
import { clip, companyDigest } from "@/lib/logic/knowledge";
import { LIVE_STATUS, PLACE_RULES, liveLookupRich, liveNeed } from "@/lib/logic/live-search";
import { attachmentsBlock, readFileBuffer, type ReadAttachment } from "@/lib/logic/attachments";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const MODEL_IDS: Record<string, LogicModelId> = Object.fromEntries([
  ...LOGIC_MODELS.flatMap((m) => [[m.apiId, m.id], [m.id, m.id]] as const),
  ...Object.entries(LEGACY_MODEL_ALIASES),
]);

const ContentBlock = z.union([
  z.object({ type: z.literal("text"), text: z.string().max(60_000) }),
  z.object({
    type: z.literal("image"),
    source: z.object({ type: z.literal("base64"), media_type: z.string(), data: z.string().max(6_000_000) }),
  }),
  z.object({
    type: z.literal("file"),
    filename: z.string().min(1).max(200),
    file_data: z.string().max(6_000_000),
  }),
]);

const Body = z.object({
  model: z.string().max(50).default("logic-swift-1.0"),
  system: z.string().max(20_000).optional(),
  max_tokens: z.number().int().min(16).max(8192).default(2048),
  stream: z.boolean().default(false),
  web_search: z.boolean().optional(),
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.union([z.string().max(60_000), z.array(ContentBlock).max(8)]),
      }),
    )
    .min(1)
    .max(100),
});

function apiErr(status: number, type: string, message: string, extraHeaders: Record<string, string> = {}) {
  return NextResponse.json(
    { error: { type, message } },
    { status, headers: { "Cache-Control": "no-store", ...extraHeaders } },
  );
}

function textFromMessage(content: z.infer<typeof Body>["messages"][number]["content"]): string {
  return typeof content === "string"
    ? content
    : content.map((p) => (p.type === "text" ? p.text : "")).join("\n");
}

export async function POST(req: Request) {
  const started = Date.now();
  const auth = await authenticateDeveloperRequest(req);
  if (!auth) {
    return apiErr(401, "authentication_error", "Missing or invalid `Authorization: Bearer lsi_live_...` or `x-api-key`.");
  }
  if (!hasDeveloperScope(auth, "messages")) {
    return apiErr(403, "permission_error", "This token does not carry the `messages` scope.");
  }
  let used: { id?: LogicModelId; label: string } = { label: "unknown" };
  /** Every request made with a valid key is recorded, also a refused or failed one. */
  const record = (statusCode: number, usage?: EngineUsage, text = "") => {
    const split = usage ? splitUsage(usage, { input: promptEstimate, output: estimateTokens(text) }) : undefined;
    return recordDeveloperUsage({
      userId: auth.userId,
      apiKeyId: auth.apiKeyId,
      source: "api",
      model: used.label,
      modelId: used.id,
      endpoint: "/api/v1/messages",
      inputTokens: split?.input,
      cachedTokens: split?.cached,
      outputTokens: split?.output,
      latencyMs: Date.now() - started,
      statusCode,
    });
  };
  let promptEstimate = 0;
  const refuse = async (...args: Parameters<typeof apiErr>) => {
    await record(args[0]);
    return apiErr(...args);
  };
  if (!auth.quota.quotaStoreAvailable) {
    return refuse(503, "api_error", "Usage protection is temporarily unavailable. Please try again shortly.");
  }

  const rl = await checkPersonRateLimit(auth.quota.unlimited, `api:v1:messages:${auth.userId}`, 30, 60_000);
  if (!rl.allowed) {
    return refuse(429, "rate_limit_error", "Rate limit exceeded (30 requests/min).", rateLimitHeaders(rl));
  }

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return refuse(400, "invalid_request_error", parsed.error.issues[0]?.message ?? "Invalid request payload.");
  }

  const modelId = MODEL_IDS[parsed.data.model.toLowerCase()];
  if (!modelId) {
    return refuse(404, "not_found_error", `Unknown model "${parsed.data.model}". Use logic-swift-1.0, logic-core-1.0, or logic-apex-1.0.`);
  }
  used = { id: modelId, label: LOGIC_MODELS.find((m) => m.id === modelId)!.label };
  if (!canUseModel(auth.planId, modelId)) {
    return refuse(403, "permission_error", `${parsed.data.model} requires a higher subscription plan.`);
  }
  if (auth.quota.blocked) {
    return refuse(429, "rate_limit_error", `Plan quota reached; resets ${resetLabel(auth.quota.blocked.resetsAt)} IST.`);
  }

  const modelSpec = LOGIC_MODELS.find((m) => m.id === modelId)!;
  const msgs = parsed.data.messages;
  const last = msgs[msgs.length - 1];
  if (last.role !== "user") {
    return refuse(400, "invalid_request_error", 'Last message must have role "user".');
  }

  const question = textFromMessage(last.content);
  const files: ReadAttachment[] = [];
  const images: string[] = [];
  if (typeof last.content !== "string") {
    let budget = 60_000;
    for (const part of last.content) {
      if (part.type === "image") {
        images.push(`data:${part.source.media_type};base64,${part.source.data}`);
      } else if (part.type === "file") {
        const m = /^data:[^;]+;base64,([\s\S]+)$/.exec(part.file_data);
        const buf = Buffer.from(m ? m[1] : part.file_data, "base64");
        const f = await readFileBuffer(part.filename, buf, budget);
        if (f.kind === "image" && f.image) images.push(f.image);
        else files.push(f);
        budget -= f.text?.length ?? 0;
      }
    }
  }

  const need =
    parsed.data.web_search === false
      ? null
      : liveNeed(question) ?? (parsed.data.web_search ? "web" : null);
  let liveBlock = "";
  let sources: Array<{ label: string; snippet: string; url?: string }> = [];
  if (need) {
    const live = await liveLookupRich(question, need).catch(() => ({ text: null, sources: [] }));
    sources = live.sources;
    if (live.text) {
      liveBlock = `LIVE WEB RESULTS (${LIVE_STATUS[need]}):\n${clip(live.text, 3200)}${need === "places" || need === "distance" || need === "locate" ? `\n${PLACE_RULES}` : ""}`;
    }
  }

  const settings = await loadSettings(auth.userId);
  const fullSystem = buildSystemPrompt(
    settings,
    auth.displayName,
    [attachmentsBlock(files), clip(companyDigest(), 5000), liveBlock].filter(Boolean).join("\n\n"),
    {
      modelLabel: modelSpec.label,
      extra: parsed.data.system ? clip(parsed.data.system, 12_000) : "Respond directly and concisely for API consumption.",
    },
  );

  const turns: ChatTurn[] = msgs.map((m, idx) => ({
    role: m.role,
    content: textFromMessage(m.content),
    ...(idx === msgs.length - 1 && images.length ? { images } : {}),
  }));

  promptEstimate = estimateTokens(fullSystem + turns.map((t) => t.content).join("\n"));
  const msgId = `msg_${crypto.randomUUID().replace(/-/g, "").slice(0, 24)}`;
  const modelSlug = modelSpec.label.toLowerCase().replace(/ /g, "-");

  const run = () =>
    streamReply({
      provider: "lit",
      model: "auto",
      system: fullSystem,
      turns,
      signal: req.signal,
      engines: images.length ? [modelSpec.visionEngine] : modelSpec.engines,
      effort: modelSpec.effort,
      maxOutput: parsed.data.max_tokens,
    });

  const finish = async (usage: EngineUsage, text: string) => {
    const split = splitUsage(usage, { input: promptEstimate, output: estimateTokens(text) });
    await Promise.all([
      db.rpc("logic_increment_usage", { p_user: auth.userId, p_messages: 1, p_byok_messages: 0, p_tokens: split.total }),
      recordSessionUse(auth.userId, auth.quota.limits.sessionHours, split.total),
      record(200, usage, text),
    ]);
    return { input_tokens: split.input, cache_read_input_tokens: split.cached, output_tokens: split.output };
  };

  if (!parsed.data.stream) {
    try {
      let text = "";
      let usage: EngineUsage = { tokens: 0 };
      for await (const ev of run()) {
        if (ev.type === "text") text += ev.text;
        else usage = ev;
      }
      if (!text.trim()) throw new ProviderError(502, "Empty response");
      const reported = await finish(usage, text);
      return NextResponse.json(
        {
          id: msgId,
          type: "message",
          role: "assistant",
          model: modelSlug,
          content: [{ type: "text", text }],
          stop_reason: "end_turn",
          usage: reported,
          sources,
        },
        { headers: { "Cache-Control": "no-store", ...rateLimitHeaders(rl) } },
      );
    } catch {
      return refuse(503, "api_error", "Logic Super Intelligence is temporarily busy. Please retry shortly.");
    }
  }

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const sendEvent = (event: string, data: unknown) =>
        controller.enqueue(enc.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      let full = "";
      let usage: EngineUsage = { tokens: 0 };
      try {
        sendEvent("message_start", {
          type: "message_start",
          message: {
            id: msgId,
            type: "message",
            role: "assistant",
            model: modelSlug,
            usage: { input_tokens: promptEstimate, output_tokens: 0 },
          },
        });
        sendEvent("content_block_start", { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } });
        for await (const ev of run()) {
          if (ev.type === "text") {
            full += ev.text;
            sendEvent("content_block_delta", {
              type: "content_block_delta",
              index: 0,
              delta: { type: "text_delta", text: ev.text },
            });
          } else {
            usage = ev;
          }
        }
        if (!full.trim()) throw new ProviderError(502, "Empty response");
        const reported = await finish(usage, full);
        sendEvent("content_block_stop", { type: "content_block_stop", index: 0 });
        sendEvent("message_delta", {
          type: "message_delta",
          delta: { stop_reason: "end_turn" },
          usage: reported,
          sources,
        });
        sendEvent("message_stop", { type: "message_stop" });
      } catch {
        await record(req.signal.aborted ? 499 : 503);
        sendEvent("error", { type: "error", error: { type: "api_error", message: "Stream interrupted." } });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
      Connection: "keep-alive",
      ...rateLimitHeaders(rl),
    },
  });
}
