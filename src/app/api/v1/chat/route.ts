import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, rateLimitHeaders } from "@/lib/ai/rate-limit";
import { buildSystemPrompt, db, loadSettings, logicQuotaHeaders, recordSessionUse, resetLabel, usageLimitsFor } from "@/lib/logic/server";
import { ProviderError, streamReply, type ChatTurn } from "@/lib/logic/providers";
import { clip, companyDigest } from "@/lib/logic/knowledge";
import { hashApiKey, looksLikeApiKey } from "@/lib/logic/api-keys";
import { LOGIC_MODELS, canUseModel, type LogicModelId } from "@/config/logic-models";
import { attachmentsBlock, readFileBuffer, type ReadAttachment } from "@/lib/logic/attachments";
import { log, requestId } from "@/lib/ops/log";
import { LIVE_STATUS, PLACE_RULES, liveLookup, liveNeed } from "@/lib/logic/live-search";

/**
 * Logic API: POST /api/v1/chat with `Authorization: Bearer lit_sk_…`.
 * OpenAI-style request and response, so existing client libraries work with a base URL change.
 * Usage counts against the key owner's Logic Super Intelligence plan.
 * Capabilities: live web search (automatic, or force it with "web_search": true),
 * files sent as content parts (PDF, DOCX, TXT, MD, CSV, HTML), images (image_url),
 * coding and writing. Keys are part of the Max plan.
 * API requests are not used to train Logic models.
 */
export const runtime = "nodejs";
export const maxDuration = 120;

const MODEL_IDS: Record<string, LogicModelId> = {
  "logic-opus-0.1": "opus",
  "logic-cadence-0.1": "cadence",
  "logic-symphony-0.1": "symphony",
  opus: "opus",
  cadence: "cadence",
  symphony: "symphony",
};

const Part = z.union([
  z.object({ type: z.literal("text"), text: z.string().max(60_000) }),
  z.object({ type: z.literal("image_url"), image_url: z.object({ url: z.string().max(6_000_000) }) }),
  z.object({ type: z.literal("file"), file: z.object({ filename: z.string().min(1).max(200), file_data: z.string().max(6_000_000) }) }),
]);

const Body = z.object({
  model: z.string().max(40).default("logic-opus-0.1"),
  messages: z
    .array(z.object({ role: z.enum(["system", "user", "assistant"]), content: z.union([z.string().max(60_000), z.array(Part).max(8)]) }))
    .min(1)
    .max(100),
  max_tokens: z.number().int().min(16).max(8192).optional(),
  stream: z.boolean().default(false),
  /** true: always search the web; false: never; omitted: search when the question needs fresh facts. */
  web_search: z.boolean().optional(),
});

type Msg = z.infer<typeof Body>["messages"][number];
const textOf = (m: Msg) => (typeof m.content === "string" ? m.content : m.content.map((p) => (p.type === "text" ? p.text : "")).join("\n"));

function err(
  status: number,
  message: string,
  type = "invalid_request_error",
  extra: Record<string, unknown> = {},
  headers: Record<string, string> = {},
) {
  return NextResponse.json(
    { error: { message, type, ...extra } },
    { status, headers: { "Cache-Control": "no-store", ...headers } },
  );
}

export async function GET() {
  return NextResponse.json({
    object: "list",
    data: LOGIC_MODELS.map((m) => ({ id: m.label.toLowerCase().replace(/ /g, "-"), object: "model", owned_by: "logic-intelligence-technologies", min_plan: m.minPlan, description: m.description })),
  });
}

export async function POST(request: Request) {
  const raw = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!looksLikeApiKey(raw)) return err(401, "Missing or malformed API key. Send `Authorization: Bearer lit_sk_…`.", "authentication_error");
  const { data: key } = await db.from("logic_api_keys").select("id, user_id, requests, revoked_at").eq("key_hash", hashApiKey(raw)).maybeSingle();
  if (!key || key.revoked_at) return err(401, "This API key is not valid or has been deleted.", "authentication_error");

  const rate = await checkRateLimit(`logic:api:${key.id}`, 30, 60_000);
  if (!rate.allowed) {
    return err(429, "Too many requests for this key. The limit is 30 per minute.", "rate_limit_error", {}, rateLimitHeaders(rate));
  }

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return err(400, "Invalid request body. Send { model, messages: [{ role, content }] }.");
  const modelId = MODEL_IDS[parsed.data.model.toLowerCase()];
  if (!modelId) return err(404, `Unknown model "${parsed.data.model}". Use logic-opus-0.1, logic-cadence-0.1 or logic-symphony-0.1.`, "not_found_error");

  const { data: auth } = await db.auth.admin.getUserById(key.user_id);
  const user = auth?.user;
  if (!user) return err(401, "The account for this key no longer exists.", "authentication_error");
  const quota = await usageLimitsFor(user);
  if (!quota.quotaStoreAvailable) {
    return err(503, "Usage protection is temporarily unavailable. Please try again shortly.", "api_error");
  }
  const responseHeaders = { ...rateLimitHeaders(rate), ...logicQuotaHeaders(quota) };
  if (!canUseModel(quota.planId, modelId)) return err(403, `${LOGIC_MODELS.find((m) => m.id === modelId)!.label} needs a higher plan. See https://www.logicintelligencetechnologies.in/logic/plans`, "permission_error", { code: "upgrade" });
  if (quota.blocked) return err(429, `Your ${quota.blocked.kind === "week" ? "weekly" : "session"} limit is used up. It resets ${resetLabel(quota.blocked.resetsAt)} IST.`, "rate_limit_error", {}, responseHeaders);

  const model = LOGIC_MODELS.find((m) => m.id === modelId)!;
  const settings = await loadSettings(user.id);
  const msgs = parsed.data.messages;
  const extraSystem = msgs.filter((m) => m.role === "system").map(textOf).join("\n\n");
  const chat = msgs.filter((m) => m.role !== "system");
  if (!chat.length || chat[chat.length - 1].role !== "user") return err(400, "The last message must have role \"user\".");
  const last = chat[chat.length - 1];
  const question = textOf(last);

  // Files and images in the last user message.
  const files: ReadAttachment[] = [];
  const images: string[] = [];
  if (typeof last.content !== "string") {
    let budget = 60_000;
    for (const p of last.content) {
      if (p.type === "image_url") {
        if (/^data:image\/(png|jpe?g|webp);base64,/.test(p.image_url.url)) images.push(p.image_url.url);
        else files.push({ name: "image", kind: "image", error: "images must be sent as base64 data URLs (PNG, JPG or WEBP)" });
      } else if (p.type === "file") {
        const m = /^data:[^;]+;base64,([\s\S]+)$/.exec(p.file.file_data);
        const buf = Buffer.from(m ? m[1] : p.file.file_data, "base64");
        const f = await readFileBuffer(p.file.filename, buf, budget);
        if (f.kind === "image" && f.image) images.push(f.image);
        else files.push(f);
        budget -= f.text?.length ?? 0;
      }
    }
  }

  // Live web search, the same sources the Logic Super Intelligence app uses.
  const want = parsed.data.web_search;
  const need = want === false ? null : liveNeed(question) ?? (want === true || (model.deep && question.length > 40) ? "wiki" : null);
  const sources: { label: string; snippet: string }[] = [];
  let liveBlock = "";
  if (need) {
    const live = await liveLookup(question, need).catch(() => null);
    if (live) sources.push({ label: LIVE_STATUS[need], snippet: clip(live, 400) });
    liveBlock = live
      ? `LIVE WEB RESULTS (fetched just now from public sources; explain them in your own words and name the source in plain text):\n${clip(live, 3200)}${need === "places" || need === "distance" || need === "locate" ? `\n${PLACE_RULES}` : ""}`
      : "LIVE WEB RESULTS: the live sources did not respond just now. Say so if the answer depends on fresh facts.";
  }

  const system = buildSystemPrompt(settings, (user.user_metadata?.full_name as string | undefined) ?? "", [attachmentsBlock(files), clip(companyDigest(), 5000), liveBlock].filter(Boolean).join("\n\n"), {
    modelLabel: model.label,
    extra: [`You are being called through the Logic API by a developer's application. Answer the request directly.`, extraSystem && `Instructions from the developer:\n${clip(extraSystem, 8000)}`].filter(Boolean).join("\n\n"),
  });
  const turns: ChatTurn[] = chat.map((m, i) => ({ role: m.role as "user" | "assistant", content: textOf(m), ...(i === chat.length - 1 && images.length ? { images } : {}) }));

  const id = `chatcmpl-${crypto.randomUUID().replace(/-/g, "").slice(0, 24)}`;
  const created = Math.floor(Date.now() / 1000);
  const label = model.label.toLowerCase().replace(/ /g, "-");
  const run = () =>
    streamReply({ provider: "lit", model: "auto", system, turns, signal: request.signal, engines: images.length ? [model.visionEngine] : model.engines, effort: model.effort, maxOutput: parsed.data.max_tokens });
  const finish = async (tokens: number) => {
    await Promise.all([
      db.rpc("logic_increment_usage", { p_user: user.id, p_messages: 1, p_byok_messages: 0, p_tokens: tokens }),
      recordSessionUse(user.id, quota.limits.sessionHours),
      db.from("logic_api_keys").update({ last_used_at: new Date().toISOString(), requests: (key.requests ?? 0) + 1 }).eq("id", key.id),
    ]);
  };

  if (!parsed.data.stream) {
    try {
      let text = "";
      let tokens = 0;
      for await (const ev of run()) {
        if (ev.type === "text") text += ev.text;
        else tokens = ev.tokens;
      }
      if (!text.trim()) throw new ProviderError(502, "empty reply");
      await finish(tokens);
      return NextResponse.json(
        { id, object: "chat.completion", created, model: label, choices: [{ index: 0, message: { role: "assistant", content: text }, finish_reason: "stop" }], usage: { total_tokens: tokens }, logic: { web_search: !!need, sources, files: files.map((f) => ({ name: f.name, read: !!f.text, error: f.error })) } },
        { headers: { "Cache-Control": "no-store", ...responseHeaders } },
      );
    } catch (e) {
      log("error", "logic_api.reply_failed", { request_id: requestId(request), key_id: key.id, model: model.id, error: e });
      return err(503, "Logic Super Intelligence is busy right now. Please try again in a moment.", "api_error");
    }
  }

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (obj: unknown) => controller.enqueue(enc.encode(`data: ${JSON.stringify(obj)}\n\n`));
      let tokens = 0;
      try {
        send({ id, object: "chat.completion.chunk", created, model: label, choices: [{ index: 0, delta: { role: "assistant" }, finish_reason: null }] });
        for await (const ev of run()) {
          if (ev.type === "text") send({ id, object: "chat.completion.chunk", created, model: label, choices: [{ index: 0, delta: { content: ev.text }, finish_reason: null }] });
          else tokens = ev.tokens;
        }
        send({ id, object: "chat.completion.chunk", created, model: label, choices: [{ index: 0, delta: {}, finish_reason: "stop" }], logic: { web_search: !!need, sources } });
        await finish(tokens);
      } catch (e) {
        log("error", "logic_api.stream_failed", { request_id: requestId(request), key_id: key.id, model: model.id, error: e });
        send({ error: { message: "Logic Super Intelligence is busy right now. Please try again in a moment.", type: "api_error" } });
      }
      controller.enqueue(enc.encode("data: [DONE]\n\n"));
      controller.close();
    },
  });
  return new Response(stream, { headers: { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-store", Connection: "keep-alive", ...responseHeaders } });
}
