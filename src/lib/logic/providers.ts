import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { getAvailableChatModels } from "@/lib/ai/groq-chatbot";
import { canAttemptCircuit, recordCircuitFailure, recordCircuitSuccess } from "@/lib/ai/circuit-breaker";
import type { ProviderId, ByokProviderId } from "@/config/logic-ai";

export type ChatTurn = { role: "user" | "assistant"; content: string; /** data: URLs of images (vision models only). */ images?: string[] };
export type StreamEvent =
  | { type: "text"; text: string }
  | { type: "done"; tokens: number; tokensIn?: number; cachedTokens?: number; model: string };

const TIMEOUT_MS = 30_000;
const MAX_OUTPUT = 4096;

const OPENAI_COMPAT: Record<"openai" | "groq" | "nvidia", string> = {
  openai: "https://api.openai.com/v1",
  groq: "https://api.groq.com/openai/v1",
  nvidia: "https://integrate.api.nvidia.com/v1",
};

/** Abort after TIMEOUT_MS of silence, or when the caller aborts. */
function linkedSignal(parent?: AbortSignal): { signal: AbortSignal; bump: () => void; clear: () => void } {
  const ctrl = new AbortController();
  let timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  const onAbort = () => ctrl.abort();
  parent?.addEventListener("abort", onAbort, { once: true });
  return {
    signal: ctrl.signal,
    bump: () => {
      clearTimeout(timer);
      timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    },
    clear: () => {
      clearTimeout(timer);
      parent?.removeEventListener("abort", onAbort);
    },
  };
}

/** Read an SSE body and yield each `data:` payload. */
async function* sseData(body: ReadableStream<Uint8Array>, bump: () => void): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    bump();
    buf += decoder.decode(value, { stream: true });
    let nl: number;
    while ((nl = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (line.startsWith("data:")) yield line.slice(5).trim();
    }
  }
  if (buf.trim().startsWith("data:")) yield buf.trim().slice(5).trim();
}

async function* openAiCompatible(
  base: string,
  apiKey: string,
  model: string,
  system: string,
  turns: ChatTurn[],
  provider: "openai" | "groq" | "nvidia",
  parent?: AbortSignal,
  opts: { effort?: "low" | "medium" | "high"; maxOutput?: number } = {},
): AsyncGenerator<StreamEvent> {
  const s = linkedSignal(parent);
  try {
    const res = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        stream: true,
        stream_options: { include_usage: true },
        ...(provider === "nvidia" ? { max_tokens: opts.maxOutput ?? MAX_OUTPUT } : { max_completion_tokens: opts.maxOutput ?? MAX_OUTPUT }),
        ...(provider === "groq" && /gpt-oss/i.test(model) && opts.effort ? { reasoning_effort: opts.effort } : {}),
        ...(provider === "groq" && /qwen|deepseek/i.test(model) ? { reasoning_format: "hidden" } : {}),
        ...(provider === "groq" && /gpt-oss/i.test(model) ? { include_reasoning: false } : {}),
        messages: [
          { role: "system", content: system },
          ...turns.map((t) =>
            t.images?.length
              ? { role: t.role, content: [{ type: "text", text: t.content }, ...t.images.map((url) => ({ type: "image_url", image_url: { url } }))] }
              : { role: t.role, content: t.content },
          ),
        ],
      }),
      signal: s.signal,
    });
    if (!res.ok || !res.body) {
      const ra = res.headers.get("retry-after");
      const raSec = ra && /^\d+(\.\d+)?$/.test(ra.trim()) ? Number(ra.trim()) * 1000 : undefined;
      throw new ProviderError(res.status, await res.text().catch(() => ""), raSec);
    }
    let tokens = 0;
    let tokensIn = 0;
    let cachedTokens = 0;
    for await (const data of sseData(res.body, s.bump)) {
      if (data === "[DONE]") break;
      let json: {
        choices?: { delta?: { content?: string } }[];
        usage?: { total_tokens?: number; prompt_tokens?: number; prompt_tokens_details?: { cached_tokens?: number } };
      };
      try {
        json = JSON.parse(data);
      } catch {
        continue;
      }
      const text = json.choices?.[0]?.delta?.content;
      if (text) yield { type: "text", text };
      if (json.usage?.total_tokens) tokens = json.usage.total_tokens;
      if (json.usage?.prompt_tokens) tokensIn = json.usage.prompt_tokens;
      if (json.usage?.prompt_tokens_details?.cached_tokens) cachedTokens = json.usage.prompt_tokens_details.cached_tokens;
    }
    yield { type: "done", tokens, tokensIn, cachedTokens, model };
  } finally {
    s.clear();
  }
}

async function* gemini(apiKey: string, model: string, system: string, turns: ChatTurn[], parent?: AbortSignal): AsyncGenerator<StreamEvent> {
  const s = linkedSignal(parent);
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`,
      {
        method: "POST",
        headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: turns.map((t) => ({ role: t.role === "assistant" ? "model" : "user", parts: [{ text: t.content }] })),
          generationConfig: { maxOutputTokens: MAX_OUTPUT },
        }),
        signal: s.signal,
      },
    );
    if (!res.ok || !res.body) throw new ProviderError(res.status, await res.text().catch(() => ""));
    let tokens = 0;
    let tokensIn = 0;
    for await (const data of sseData(res.body, s.bump)) {
      let json: { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[]; usageMetadata?: { totalTokenCount?: number; promptTokenCount?: number } };
      try {
        json = JSON.parse(data);
      } catch {
        continue;
      }
      for (const p of json.candidates?.[0]?.content?.parts ?? []) if (p.text && !p.thought) yield { type: "text", text: p.text };
      if (json.usageMetadata?.totalTokenCount) tokens = json.usageMetadata.totalTokenCount;
      if (json.usageMetadata?.promptTokenCount) tokensIn = json.usageMetadata.promptTokenCount;
    }
    yield { type: "done", tokens, tokensIn, model };
  } finally {
    s.clear();
  }
}

/** Models that accept output_config.effort and the server-side refusal fallback. */
const CLAUDE_5_FAMILY = /^claude-(opus|sonnet|haiku|fable)-5/;
const CLAUDE_FALLBACK_MODELS = new Set(["claude-fable-5-2", "claude-fable-5-1", "claude-opus-5-5", "claude-opus-5", "claude-sonnet-5-5"]);

async function* anthropic(apiKey: string, model: string, system: string, turns: ChatTurn[], parent?: AbortSignal): AsyncGenerator<StreamEvent> {
  const client = new Anthropic({ apiKey, timeout: 120_000, maxRetries: 1 });
  const useFallback = CLAUDE_FALLBACK_MODELS.has(model);
  const stream = client.beta.messages.stream(
    {
      model,
      max_tokens: MAX_OUTPUT * 4,
      system,
      messages: turns.map((t) => ({ role: t.role, content: t.content })),
      // Chat replies: low effort keeps answers fast; thinking stays adaptive by default.
      ...(CLAUDE_5_FAMILY.test(model) ? { output_config: { effort: "low" as const } } : {}),
      // If Claude declines, the API retries on a suitable fallback model in the same call.
      ...(useFallback ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
    },
    { signal: parent },
  );
  try {
    for await (const event of stream) {
      if (event.type === "content_block_delta" && event.delta.type === "text_delta") yield { type: "text", text: event.delta.text };
    }
    const final = await stream.finalMessage();
    if (final.stop_reason === "refusal") yield { type: "text", text: "\n\n_The model declined to answer this request._" };
    yield { type: "done", tokens: (final.usage.input_tokens ?? 0) + (final.usage.output_tokens ?? 0), tokensIn: final.usage.input_tokens ?? 0, model: final.model };
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) throw new ProviderError(401, "invalid key");
    if (error instanceof Anthropic.RateLimitError) throw new ProviderError(429, "rate limited");
    if (error instanceof Anthropic.APIError) throw new ProviderError(error.status ?? 502, error.message);
    throw error;
  }
}

export class ProviderError extends Error {
  constructor(public status: number, detail: string, public retryAfterMs?: number) {
    super(`provider_${status}: ${detail.slice(0, 200)}`);
  }
}

function jitterBackoffMs(attempt: number, retryAfterMs?: number): number {
  const base = Math.min(4000, 350 * 2 ** Math.min(attempt, 3));
  const fullJitter = Math.floor(Math.random() * base);
  if (retryAfterMs && retryAfterMs > 0) return Math.min(6000, Math.max(retryAfterMs, fullJitter));
  return fullJitter;
}

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new Error("aborted"));
    }, { once: true });
  });

/** Groq models that are not chat models, or that print their reasoning. */
const NOT_CHAT = /whisper|guard|tts|orpheus|playai|compound|distil|safeguard|allam/i;

/** Rough token count (Groq's limits are in tokens; about 3.6 characters each for this content). */
const approxTokens = (system: string, turns: ChatTurn[]) => Math.ceil((system.length + turns.reduce((n, t) => n + t.content.length, 0)) / 3.6);

/** The main Logic engine (Groq): engine preference, vision routing, lean retries. */
async function* groqEngine(
  key: string,
  opts: { system: string; leanSystem?: string; turns: ChatTurn[]; signal?: AbortSignal; engines?: string[]; effort?: "low" | "medium" | "high"; maxOutput?: number },
): AsyncGenerator<StreamEvent> {
  const { system, signal, turns } = opts;
  if (!canAttemptCircuit("lit-groq")) throw new ProviderError(503, "provider circuit open");
  const available = (await getAvailableChatModels(key)).filter((m) => !NOT_CHAT.test(m));
  const preferred = (opts.engines ?? []).filter((m) => available.includes(m));
  const models = [...preferred, ...available.filter((m) => !preferred.includes(m))];
  let hasImages = turns.some((t) => t.images?.length);
  let workTurns = turns;
  const visionPreferred = preferred.filter((m) => /qwen|vision|scout|llama-4|pixtral/i.test(m));
  if (hasImages && visionPreferred.length === 0) {
    // No image-capable model is enabled on this account: send the text only and say so honestly.
    hasImages = false;
    workTurns = turns.map((t) => (t.images?.length ? { role: t.role, content: `${t.content}\n\n[The user attached ${t.images.length} image(s), but image reading is not switched on yet. Say so briefly and ask them to describe the image or paste its text.]` } : t));
  }
  const orderedModels = hasImages ? [...visionPreferred, ...models.filter((m) => !visionPreferred.includes(m))] : models;
  const attempts = [
    { system, turns: workTurns },
    { system: opts.leanSystem ?? system, turns: workTurns.slice(-3) },
  ];
  let lastError: unknown = null;
  for (const model of orderedModels.slice(0, hasImages ? Math.max(1, visionPreferred.length) : 4)) {
    for (const attempt of attempts) {
      for (let r = 0; r < 2; r++) {
        let started = false;
        try {
          for await (const ev of openAiCompatible(OPENAI_COMPAT.groq, key, model, attempt.system, attempt.turns, "groq", signal, { effort: opts.effort, maxOutput: opts.maxOutput })) {
            started = true;
            if (ev.type === "done") recordCircuitSuccess("lit-groq");
            yield ev;
          }
          if (started) return;
          break;
        } catch (error) {
          lastError = error;
          // Never restart a reply that has already started streaming (it would repeat text).
          if (signal?.aborted || started) throw error;
          const status = error instanceof ProviderError ? error.status : 0;
          const ra = error instanceof ProviderError ? error.retryAfterMs : undefined;
          console.warn("[logic-ai] attempt failed", model, status, `~${approxTokens(attempt.system, attempt.turns)} tokens`);
          if (status === 429 && r === 0) {
            await wait(jitterBackoffMs(r, ra), signal);
            continue;
          }
          if (status >= 500 || status === 0) recordCircuitFailure("lit-groq");
          if (status !== 413) break;
        }
      }
    }
  }
  throw lastError ?? new ProviderError(503, "no lit model available");

}

/**
 * Stream a reply from the chosen provider. `lit` uses LIT's own Groq key and
 * tries up to four models. If a model says the request is too large (413) or
 * its per-minute budget is used (429), it retries with the smaller
 * `leanSystem` and recent history, then moves to the next model.
 */
export async function* streamReply(opts: {
  provider: ProviderId;
  model: string;
  apiKey?: string;
  system: string;
  leanSystem?: string;
  turns: ChatTurn[];
  signal?: AbortSignal;
  /** LIT models: preferred Groq engines, in order. */
  engines?: string[];
  effort?: "low" | "medium" | "high";
  maxOutput?: number;
}): AsyncGenerator<StreamEvent> {
  const { provider, system, signal } = opts;
  // Images only go to providers/models that can see them; others get the text.
  const turns = opts.turns;
  if (provider === "lit") {
    const { litUpstreams } = await import("./upstreams");
    const upstreams = litUpstreams(process.env);
    if (upstreams.length === 0) throw new ProviderError(503, "lit model not configured");
    let lastError: unknown = null;
    for (const up of upstreams) {
      let started = false;
      try {
        if (up.id === "groq") {
          for await (const ev of groqEngine(up.apiKey, { ...opts, turns })) {
            started = true;
            yield ev;
          }
        } else {
          // Backup and own models get text; image turns are described instead.
          const textTurns = turns.map((t) => (t.images?.length ? { role: t.role, content: `${t.content}\n\n[The user attached ${t.images.length} image(s). Ask them to describe it or paste its text.]` } : { role: t.role, content: t.content }));
          for await (const ev of openAiCompatible(up.baseUrl, up.apiKey, up.model ?? opts.model, system, textTurns, "openai", signal, { maxOutput: opts.maxOutput })) {
            started = true;
            yield ev;
          }
        }
        if (started) return;
      } catch (error) {
        lastError = error;
        if (signal?.aborted || started) throw error;
        console.warn("[logic-ai] upstream failed, trying next", up.id, error instanceof ProviderError ? error.status : 0);
      }
    }
    throw lastError ?? new ProviderError(503, "no lit model available");
  }
  if (!opts.apiKey) throw new ProviderError(401, "missing key");
  if (provider === "anthropic") yield* anthropic(opts.apiKey, opts.model, system, turns, signal);
  else if (provider === "gemini") yield* gemini(opts.apiKey, opts.model, system, turns, signal);
  else yield* openAiCompatible(OPENAI_COMPAT[provider], opts.apiKey, opts.model, system, turns, provider, signal);
}

/** Check a key by listing its models (free on every provider). Returns chat-capable model ids. */
export async function listProviderModels(provider: ByokProviderId, apiKey: string): Promise<string[]> {
  const signal = AbortSignal.timeout(10_000);
  if (provider === "anthropic") {
    const client = new Anthropic({ apiKey, maxRetries: 0, timeout: 10_000 });
    const ids: string[] = [];
    try {
      for await (const m of client.models.list({ limit: 100 })) ids.push(m.id);
    } catch (error) {
      if (error instanceof Anthropic.APIError) throw new ProviderError(error.status ?? 502, error.message);
      throw error;
    }
    return ids.slice(0, 40);
  }
  if (provider === "gemini") {
    const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", { headers: { "x-goog-api-key": apiKey }, signal });
    if (!res.ok) throw new ProviderError(res.status, await res.text().catch(() => ""));
    const json = (await res.json()) as { models?: { name: string; supportedGenerationMethods?: string[] }[] };
    return (json.models ?? [])
      .filter((m) => m.supportedGenerationMethods?.includes("generateContent") && /gemini/i.test(m.name) && !/embedding|image|tts|audio|live/i.test(m.name))
      .map((m) => m.name.replace(/^models\//, ""))
      .reverse()
      .slice(0, 40);
  }
  const res = await fetch(`${OPENAI_COMPAT[provider]}/models`, { headers: { Authorization: `Bearer ${apiKey}` }, signal });
  if (!res.ok) throw new ProviderError(res.status, await res.text().catch(() => ""));
  const json = (await res.json()) as { data?: { id: string; created?: number }[] };
  const exclude = /embed|whisper|tts|audio|realtime|transcribe|image|dall-e|moderation|guard|rerank|search|instruct-\d|davinci|babbage|orpheus|clip|vision-only|safety/i;
  const include =
    provider === "openai" ? /^(gpt-|o\d|chatgpt-)/i : provider === "nvidia" ? /(instruct|chat|nemotron|llama|mistral|qwen|deepseek|gemma|phi)/i : /./;
  return (json.data ?? [])
    .filter((m) => include.test(m.id) && !exclude.test(m.id))
    .sort((a, b) => (b.created ?? 0) - (a.created ?? 0))
    .map((m) => m.id)
    .slice(0, 40);
}
