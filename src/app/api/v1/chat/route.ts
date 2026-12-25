import { NextResponse } from "next/server";
import { checkPersonRateLimit, rateLimitHeaders } from "@/lib/ai/rate-limit";
import { buildSystemPrompt, db, loadSettings, logicQuotaHeaders, recordSessionUse, resetLabel } from "@/lib/logic/server";
import { ProviderError, streamReply, type ChatTurn } from "@/lib/logic/providers";
import { clip, companyDigest } from "@/lib/logic/knowledge";
import { LogicApiChatBody, type ApiChatMessage } from "@/lib/logic/api-chat-schema";
import { LOGIC_MODELS, canUseModel, type LogicModelId, LEGACY_MODEL_ALIASES } from "@/config/logic-models";
import { attachmentsBlock, readFileBuffer, type ReadAttachment } from "@/lib/logic/attachments";
import { log, requestId } from "@/lib/ops/log";
import { reserveEstimatePaise, usageCostPaise, type RateCard } from "@/lib/billing/wallet";
import { LIVE_STATUS, PLACE_RULES, liveLookup, liveNeed } from "@/lib/logic/live-search";
import { authenticateDeveloperRequest, hasDeveloperScope, recordDeveloperUsage } from "@/lib/mcp/auth";
import { splitUsage, type EngineUsage, type TokenSplit } from "@/lib/logic/usage-split";
import { estimateTokens } from "@/lib/logic/token-estimate";

/**
 * Logic API: POST /api/v1/chat with `Authorization: Bearer lsi_live_…`.
 * OpenAI-style request and response, so existing client libraries work with a base URL change.
 * Usage counts against the key owner's Logic Super Intelligence plan.
 * Capabilities: live web search (automatic, or force it with "web_search": true),
 * files sent as content parts (PDF, DOCX, text, Markdown, CSV, HTML, JSON, XML, YAML, code), images (image_url),
 * coding and writing. Keys are part of the Max plan.
 * API requests are not used to train Logic models.
 */
export const runtime = "nodejs";
export const maxDuration = 120;

const MODEL_IDS: Record<string, LogicModelId> = Object.fromEntries([
  ...LOGIC_MODELS.flatMap((m) => [[m.apiId, m.id], [m.id, m.id]] as const),
  ...Object.entries(LEGACY_MODEL_ALIASES),
]);

type Msg = ApiChatMessage;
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
  const auth = await authenticateDeveloperRequest(request);
  if (!auth) return err(401, "Missing or invalid developer credential. Send a scoped LSI API key or OAuth token.", "authentication_error");
  if (!hasDeveloperScope(auth, "messages")) return err(403, "This credential does not carry the `messages` scope.", "permission_error");

  const started = Date.now();
  let used: { id?: LogicModelId; label: string } = { label: "unknown" };
  /** Every request made with a valid key is recorded, also a refused or failed one. */
  const record = (statusCode: number, split?: TokenSplit) =>
    recordDeveloperUsage({
      userId: auth.userId,
      apiKeyId: auth.apiKeyId,
      source: "api",
      model: used.label,
      modelId: used.id,
      endpoint: "/api/v1/chat",
      inputTokens: split?.input,
      cachedTokens: split?.cached,
      outputTokens: split?.output,
      latencyMs: Date.now() - started,
      statusCode,
    });
  const refuse = async (...args: Parameters<typeof err>) => {
    await record(args[0]);
    return err(...args);
  };

  const rate = await checkPersonRateLimit(auth.quota.unlimited, `logic:api:${auth.apiKeyId ?? auth.userId}`, 30, 60_000);
  if (!rate.allowed) {
    return refuse(429, "Too many requests for this key. The limit is 30 per minute.", "rate_limit_error", {}, rateLimitHeaders(rate));
  }

  const parsed = LogicApiChatBody.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return refuse(400, "Invalid request body. Send { model, messages: [{ role, content }] }.");
  const modelId = MODEL_IDS[parsed.data.model.toLowerCase()];
  if (!modelId) return refuse(404, `Unknown model "${parsed.data.model}". Use ${LOGIC_MODELS.map((m) => m.apiId).join(", ")}.`, "not_found_error");

  used = { id: modelId, label: LOGIC_MODELS.find((m) => m.id === modelId)!.label };

  const quota = auth.quota;
  if (!quota.quotaStoreAvailable) {
    return refuse(503, "Usage protection is temporarily unavailable. Please try again shortly.", "api_error");
  }
  const responseHeaders = { ...rateLimitHeaders(rate), ...logicQuotaHeaders(quota) };
  if (!canUseModel(quota.planId, modelId)) return refuse(403, `${LOGIC_MODELS.find((m) => m.id === modelId)!.label} needs a higher plan. See https://www.logicintelligencetechnologies.in/logic/plans`, "permission_error", { code: "upgrade" });
  // Plan allowance used up → continue pay-as-you-go from the Logic Console wallet, if it has funds.
  let walletHold: string | null = null;
  let walletCard: RateCard | null = null;
  if (quota.blocked) {
    const { rateCardFor, reserveWallet } = await import("@/lib/billing/wallet-store");
    walletCard = await rateCardFor(modelId);
    if (walletCard) {
      walletHold = await reserveWallet(auth.userId, `api:${crypto.randomUUID()}`, reserveEstimatePaise(parsed.data.max_tokens, walletCard), modelId);
    }
    if (!walletHold) {
      return refuse(429, `Your ${quota.blocked.kind === "week" ? "weekly" : "session"} limit is used up. It resets ${resetLabel(quota.blocked.resetsAt)} IST. Add funds at https://www.logicintelligencetechnologies.in/console/billing/add-funds to keep going now.`, "rate_limit_error", {}, responseHeaders);
    }
  }
  const settleHold = async (tokens: number, failed: boolean) => {
    if (!walletHold || !walletCard) return;
    const { maybeSendReloadReminder, settleWallet } = await import("@/lib/billing/wallet-store");
    await settleWallet(walletHold, failed ? 0 : usageCostPaise(tokens, walletCard), failed).catch((e) =>
      log("error", "logic_api.wallet_settle_failed", { request_id: requestId(request), error: e }),
    );
    if (!failed) void maybeSendReloadReminder(auth.userId).catch(() => undefined);
  };

  const model = LOGIC_MODELS.find((m) => m.id === modelId)!;
  const settings = await loadSettings(auth.userId);
  const msgs = parsed.data.messages;
  const extraSystem = msgs.filter((m) => m.role === "system").map(textOf).join("\n\n");
  const chat = msgs.filter((m) => m.role !== "system");
  if (!chat.length || chat[chat.length - 1].role !== "user") {
    await settleHold(0, true);
    return refuse(400, "The last message must have role \"user\".");
  }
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

  const system = buildSystemPrompt(settings, auth.displayName, [attachmentsBlock(files), clip(companyDigest(), 5000), liveBlock].filter(Boolean).join("\n\n"), {
    modelLabel: model.label,
    extra: [`You are being called through the Logic API by a developer's application. Answer the request directly.`, extraSystem && `Instructions from the developer:\n${clip(extraSystem, 8000)}`].filter(Boolean).join("\n\n"),
  });
  const turns: ChatTurn[] = chat.map((m, i) => ({ role: m.role as "user" | "assistant", content: textOf(m), ...(i === chat.length - 1 && images.length ? { images } : {}) }));

  const id = `chatcmpl-${crypto.randomUUID().replace(/-/g, "").slice(0, 24)}`;
  const created = Math.floor(Date.now() / 1000);
  const label = model.label.toLowerCase().replace(/ /g, "-");
  const run = () =>
    streamReply({ provider: "lit", model: "auto", system, turns, signal: request.signal, engines: images.length ? [model.visionEngine] : model.engines, effort: model.effort, maxOutput: parsed.data.max_tokens });
  const finish = async (usage: EngineUsage, text: string, statusCode = 200) => {
    const split = splitUsage(usage, { input: estimateTokens(system + turns.map((t) => t.content).join("\n")), output: estimateTokens(text) });
    const tokens = split.total;
    await Promise.all([
      db.rpc("logic_increment_usage", { p_user: auth.userId, p_messages: 1, p_byok_messages: 0, p_tokens: tokens }),
      recordSessionUse(auth.userId, quota.limits.sessionHours, tokens),
      record(statusCode, split),
    ]);
    await settleHold(tokens, false);
    return split;
  };
  const apiUsage = (split: TokenSplit) => ({ prompt_tokens: split.input, completion_tokens: split.output, total_tokens: split.total, prompt_tokens_details: { cached_tokens: split.cached } });

  if (!parsed.data.stream) {
    try {
      let text = "";
      let usage: EngineUsage = { tokens: 0 };
      for await (const ev of run()) {
        if (ev.type === "text") text += ev.text;
        else usage = ev;
      }
      if (!text.trim()) throw new ProviderError(502, "empty reply");
      const split = await finish(usage, text);
      return NextResponse.json(
        { id, object: "chat.completion", created, model: label, choices: [{ index: 0, message: { role: "assistant", content: text }, finish_reason: "stop" }], usage: apiUsage(split), logic: { web_search: !!need, sources, files: files.map((f) => ({ name: f.name, read: !!f.text, error: f.error })) } },
        { headers: { "Cache-Control": "no-store", ...responseHeaders } },
      );
    } catch (e) {
      log("error", "logic_api.reply_failed", { request_id: requestId(request), key_id: auth.apiKeyId ?? null, model: model.id, error: e });
      await settleHold(0, true);
      return refuse(503, "Logic Super Intelligence is busy right now. Please try again in a moment.", "api_error");
    }
  }

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (obj: unknown) => controller.enqueue(enc.encode(`data: ${JSON.stringify(obj)}\n\n`));
      let usage: EngineUsage = { tokens: 0 };
      let text = "";
      try {
        send({ id, object: "chat.completion.chunk", created, model: label, choices: [{ index: 0, delta: { role: "assistant" }, finish_reason: null }] });
        for await (const ev of run()) {
          if (ev.type === "text") {
            text += ev.text;
            send({ id, object: "chat.completion.chunk", created, model: label, choices: [{ index: 0, delta: { content: ev.text }, finish_reason: null }] });
          } else usage = ev;
        }
        if (!text.trim()) throw new ProviderError(502, "empty reply");
        const split = await finish(usage, text);
        send({ id, object: "chat.completion.chunk", created, model: label, choices: [{ index: 0, delta: {}, finish_reason: "stop" }], usage: apiUsage(split), logic: { web_search: !!need, sources } });
      } catch (e) {
        log("error", "logic_api.stream_failed", { request_id: requestId(request), key_id: auth.apiKeyId ?? null, model: model.id, error: e });
        const failedStatus = request.signal.aborted ? 499 : 503;
        // Text already sent counts, also when the caller hangs up before the end.
        if (text.trim()) await finish(usage, text, failedStatus);
        else {
          await settleHold(0, true);
          await record(failedStatus);
        }
        if (!request.signal.aborted) send({ error: { message: "Logic Super Intelligence is busy right now. Please try again in a moment.", type: "api_error" } });
      }
      try {
        controller.enqueue(enc.encode("data: [DONE]\n\n"));
        controller.close();
      } catch {
        /* the caller already hung up */
      }
    },
  });
  return new Response(stream, { headers: { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-store", Connection: "keep-alive", ...responseHeaders } });
}
