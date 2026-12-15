import "server-only";

/**
 * Server side of Groundline Studio's image analysis.
 * Mirrors the original Groundline API contract (same request/response shape),
 * now running inside the LIT website and calling a Groq vision model.
 */

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
export const MAX_OBJECTIVE_CHARS = 500;
export const ALLOWED_IMAGE_MIME = ["image/png", "image/jpeg", "image/webp"] as const;

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODELS_URL = "https://api.groq.com/openai/v1/models";
const FALLBACK_VISION_MODELS = [
  "meta-llama/llama-4-scout-17b-16e-instruct",
  "meta-llama/llama-4-maverick-17b-128e-instruct",
];
const TIMEOUT_MS = 30_000;

export type Fact = { label: string; value: string; confidence: number };

export type AnalyzeResponse = {
  status: "completed" | "refused";
  mode: "live" | "UNAVAILABLE";
  model: string;
  objective_length: number;
  facts: Fact[];
  overall_confidence: number;
  usage: { input_tokens: number; output_tokens: number; total_tokens: number; estimated_cost_usd: number };
  elapsed_ms: number;
  target_found: false;
  target_region: null;
  target_phrase: null;
  refusal_message: string | null;
};

/** Designed refusals that never reach a model (same rules as the original API). */
export function outOfScopeRefusal(objective: string): string | null {
  const n = objective.toLowerCase().replace(/\s+/g, " ").trim();
  const medical = /\b(medical|prescription|patient|clinical|diagnos(?:e|is|ing)|dosage|blood test|lab result)\b/.test(n);
  if (medical && /\b(document|record|prescription|diagnos(?:e|is|ing)|interpret|explain|read|advice|result)\b/.test(n)) {
    return "Groundline cannot interpret medical documents or provide medical guidance. Please consult a qualified medical professional. This request was not sent to an AI provider.";
  }
  const electrical = /\b(electrical|electric|wiring|wire|mains)\b/.test(n);
  if (electrical && /\b(repair|fix|guidance|instructions|how to|rewire|troubleshoot)\b/.test(n)) {
    return "Groundline cannot provide electrical wiring repair guidance. Electrical work can be dangerous; consult a qualified electrician. This request was not sent to an AI provider.";
  }
  return null;
}

/** Decode a base64 body (optionally a data URL) and return its byte length, or null if invalid. */
export function decodedImageBytes(value: string): number | null {
  const payload = value.startsWith("data:") ? value.split(",", 2)[1] ?? "" : value;
  if (!payload || !/^[A-Za-z0-9+/]+={0,2}$/.test(payload)) return null;
  const padding = payload.endsWith("==") ? 2 : payload.endsWith("=") ? 1 : 0;
  return Math.floor((payload.length * 3) / 4) - padding;
}

const clamp01 = (v: unknown) => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0;
};

/** Turn the model's JSON text into facts; never invent structure. */
export function factsFromText(text: string): { facts: Fact[]; overall: number } {
  let data: unknown = null;
  const trimmed = (text || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/```$/, "");
  try {
    data = JSON.parse(trimmed);
  } catch {
    data = null;
  }
  const facts: Fact[] = [];
  if (data && typeof data === "object" && Array.isArray((data as { facts?: unknown }).facts)) {
    for (const item of (data as { facts: unknown[] }).facts) {
      if (!item || typeof item !== "object") continue;
      const it = item as Record<string, unknown>;
      const label = String(it.label ?? "").trim().slice(0, 80);
      const value = String(it.value ?? "").trim().slice(0, 300);
      if (!label && !value) continue;
      facts.push({ label: label || "fact", value, confidence: clamp01(it.confidence) });
      if (facts.length >= 12) break;
    }
  }
  if (!facts.length) {
    return { facts: [{ label: "raw_model_output", value: trimmed.slice(0, MAX_OBJECTIVE_CHARS), confidence: 0 }], overall: 0 };
  }
  const d = data as Record<string, unknown>;
  const overall = "overall_confidence" in d
    ? clamp01(d.overall_confidence)
    : Math.round((facts.reduce((s, f) => s + f.confidence, 0) / facts.length) * 1000) / 1000;
  return { facts, overall };
}

async function visionModels(key: string): Promise<string[]> {
  try {
    const res = await fetch(GROQ_MODELS_URL, { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(5000) });
    if (res.ok) {
      const json = (await res.json()) as { data?: { id: string }[] };
      const ids = (json.data ?? []).map((m) => m.id).filter((id) => /llama-4|vision/i.test(id));
      if (ids.length) return [...new Set([...FALLBACK_VISION_MODELS.filter((m) => ids.includes(m)), ...ids])];
    }
  } catch {
    /* fall back to the known list */
  }
  return FALLBACK_VISION_MODELS;
}

const SYSTEM_PROMPT = `You are Groundline, a careful vision assistant by Logic Intelligence Technologies.
Read ONLY what is visible in the image that helps with the user's objective.
Reply with JSON only, no prose, in exactly this shape:
{"facts":[{"label":"short_snake_case_name","value":"text exactly as visible","confidence":0.0}],"overall_confidence":0.0}
Rules: at most 8 facts; copy text exactly as printed; confidence is 0..1 and must be lower when text is blurry or partly hidden;
never guess hidden values; never give medical, legal, financial or electrical-repair advice; never suggest purchases or form submissions.`;

/** Analyze one image against an objective with a Groq vision model. */
export async function analyzeWithVision(input: {
  objective: string;
  mimeType: string;
  imageBase64: string;
}): Promise<AnalyzeResponse> {
  const started = Date.now();
  const key = process.env.GROQ_API_KEY?.trim();
  if (!key) throw new Error("vision_not_configured");
  const dataUrl = input.imageBase64.startsWith("data:")
    ? input.imageBase64
    : `data:${input.mimeType};base64,${input.imageBase64}`;

  let lastError = "vision_unavailable";
  for (const model of await visionModels(key)) {
    const res = await fetch(GROQ_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        max_completion_tokens: 600,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          {
            role: "user",
            content: [
              { type: "text", text: `Objective: ${input.objective}` },
              { type: "image_url", image_url: { url: dataUrl } },
            ],
          },
        ],
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }).catch(() => null);
    if (!res || !res.ok) {
      lastError = res ? `provider_${res.status}` : "provider_timeout";
      continue;
    }
    const json = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
      usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
    };
    const { facts, overall } = factsFromText(json.choices?.[0]?.message?.content ?? "");
    return {
      status: "completed",
      mode: "live",
      model,
      objective_length: input.objective.length,
      facts,
      overall_confidence: overall,
      usage: {
        input_tokens: json.usage?.prompt_tokens ?? 0,
        output_tokens: json.usage?.completion_tokens ?? 0,
        total_tokens: json.usage?.total_tokens ?? 0,
        estimated_cost_usd: 0,
      },
      elapsed_ms: Date.now() - started,
      target_found: false,
      target_region: null,
      target_phrase: null,
      refusal_message: null,
    };
  }
  throw new Error(lastError);
}
