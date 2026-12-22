/**
 * Where LIT's own Logic models run, in order. Groq stays the main engine;
 * two optional OpenAI-compatible upstreams make Logic independent of any one
 * provider:
 *
 *  - LOGIC_OWN_MODEL_BASE_URL / _API_KEY / _MODEL — a model LIT trained or
 *    fine-tuned itself (see training/), served from any OpenAI-compatible host.
 *    Used FIRST only when LOGIC_OWN_MODEL_PRIMARY=1 (set after it beats the
 *    current engine on the evaluation set); otherwise it is a fallback.
 *  - LOGIC_FALLBACK_BASE_URL / _API_KEY / _MODEL — a second provider used
 *    when the main engine is down, rate-limited or unconfigured.
 *
 * Pure: reads only the env object it is given.
 */
export type Upstream = { id: "own" | "groq" | "fallback"; baseUrl: string; apiKey: string; model: string | null };

type Env = Readonly<Record<string, string | undefined>>;

function https(url: string | undefined): string | null {
  const u = url?.trim().replace(/\/+$/, "");
  if (!u) return null;
  try {
    const parsed = new URL(u);
    return parsed.protocol === "https:" ? u : null;
  } catch {
    return null;
  }
}

function fromEnv(env: Env, prefix: string, id: Upstream["id"]): Upstream | null {
  const baseUrl = https(env[`${prefix}_BASE_URL`]);
  const apiKey = env[`${prefix}_API_KEY`]?.trim();
  const model = env[`${prefix}_MODEL`]?.trim();
  return baseUrl && apiKey && model ? { id, baseUrl, apiKey, model } : null;
}

export function litUpstreams(env: Env): Upstream[] {
  const own = fromEnv(env, "LOGIC_OWN_MODEL", "own");
  const backup = fromEnv(env, "LOGIC_FALLBACK", "fallback");
  const groqKey = env.GROQ_API_KEY?.trim();
  const groq: Upstream | null = groqKey ? { id: "groq", baseUrl: "https://api.groq.com/openai/v1", apiKey: groqKey, model: null } : null;
  const ownFirst = own && env.LOGIC_OWN_MODEL_PRIMARY?.trim() === "1";
  return [ownFirst ? own : null, groq, ownFirst ? null : own, backup].filter((u): u is Upstream => u !== null);
}
