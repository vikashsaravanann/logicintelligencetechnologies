import { NextResponse } from "next/server";
import { z } from "zod";
import { listProviderModels, ProviderError } from "@/lib/logic/providers";
import { db, getProviderKey, getSignedInUser } from "@/lib/logic/server";
import { rateLimit } from "@/lib/ai/rate-limit";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ provider: string }> };
const Provider = z.enum(["openai", "anthropic", "gemini", "nvidia", "groq"]);

/** Test a saved key again and refresh its model list. */
export async function POST(_req: Request, { params }: Ctx) {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const provider = Provider.safeParse((await params).provider);
  if (!provider.success) return NextResponse.json({ error: "Unknown provider" }, { status: 404 });
  if (!(await rateLimit(`logic:keys:${user.id}`, 10, 10 * 60_000))) return NextResponse.json({ error: "Too many attempts. Please wait a few minutes." }, { status: 429 });
  let key: string | null;
  try {
    key = await getProviderKey(user.id, provider.data);
  } catch {
    key = null;
  }
  if (!key) return NextResponse.json({ error: "No saved key for this provider." }, { status: 404 });
  try {
    const models = await listProviderModels(provider.data, key);
    await db.from("user_provider_keys").update({ status: "valid", models, updated_at: new Date().toISOString() }).eq("user_id", user.id).eq("provider", provider.data);
    return NextResponse.json({ ok: true, status: "valid", models });
  } catch (error) {
    const auth = error instanceof ProviderError && (error.status === 401 || error.status === 403);
    if (auth) await db.from("user_provider_keys").update({ status: "invalid", updated_at: new Date().toISOString() }).eq("user_id", user.id).eq("provider", provider.data);
    return NextResponse.json({ ok: false, status: auth ? "invalid" : "unknown", error: auth ? "The provider rejected this key." : "Couldn't reach the provider. Try again." }, { status: 200 });
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const provider = Provider.safeParse((await params).provider);
  if (!provider.success) return NextResponse.json({ error: "Unknown provider" }, { status: 404 });
  const { error } = await db.from("user_provider_keys").delete().eq("user_id", user.id).eq("provider", provider.data);
  if (error) return NextResponse.json({ error: "The key could not be deleted. Please try again." }, { status: 503 });
  return NextResponse.json({ ok: true });
}
