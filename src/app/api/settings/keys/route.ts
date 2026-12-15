import { NextResponse } from "next/server";
import { z } from "zod";
import { BYOK_PROVIDERS } from "@/config/logic-ai";
import { encryptSecret, isByokConfigured } from "@/lib/logic/crypto";
import { listProviderModels, ProviderError } from "@/lib/logic/providers";
import { db, getSignedInUser } from "@/lib/logic/server";
import { rateLimit } from "@/lib/ai/rate-limit";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "private, no-store" };

/** The user's saved provider keys: provider, last 4 characters, status, models. Never the key. */
export async function GET() {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const { data } = await db
    .from("user_provider_keys")
    .select("provider, last4, status, models, last_used_at, updated_at")
    .eq("user_id", user.id)
    .order("provider");
  return NextResponse.json({ keys: data ?? [], configured: isByokConfigured() }, { headers: noStore });
}

const Body = z.object({ provider: z.enum(["openai", "anthropic", "gemini", "nvidia", "groq"]), apiKey: z.string().trim().min(16).max(400) });

/** Save (or replace) a key. It is checked against the provider before it is stored. */
export async function POST(request: Request) {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  if (!isByokConfigured()) return NextResponse.json({ error: "Saving keys is not available right now." }, { status: 503 });
  if (!(await rateLimit(`logic:keys:${user.id}`, 10, 10 * 60_000))) {
    return NextResponse.json({ error: "Too many attempts. Please wait a few minutes." }, { status: 429 });
  }
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Paste a valid API key." }, { status: 422 });
  const { provider, apiKey } = parsed.data;
  const meta = BYOK_PROVIDERS.find((p) => p.id === provider)!;
  if (!meta.keyPattern.test(apiKey)) return NextResponse.json({ error: `That doesn't look like a ${meta.label} key (${meta.keyHint}).` }, { status: 422 });

  let models: string[];
  try {
    models = await listProviderModels(provider, apiKey);
  } catch (error) {
    const status = error instanceof ProviderError ? error.status : 0;
    const msg = status === 401 || status === 403 ? `${meta.label} rejected this key.` : `We couldn't reach ${meta.label} to check this key. Please try again.`;
    return NextResponse.json({ error: msg }, { status: 422 });
  }
  if (!models.length) return NextResponse.json({ error: `This ${meta.label} key has no chat models available.` }, { status: 422 });

  const now = new Date().toISOString();
  const { error } = await db.from("user_provider_keys").upsert(
    { user_id: user.id, provider, ciphertext: encryptSecret(apiKey, user.id), last4: apiKey.slice(-4), status: "valid", models, updated_at: now },
    { onConflict: "user_id,provider" },
  );
  if (error) return NextResponse.json({ error: "Could not save the key." }, { status: 500 });
  return NextResponse.json({ ok: true, provider, last4: apiKey.slice(-4), models }, { headers: noStore });
}
