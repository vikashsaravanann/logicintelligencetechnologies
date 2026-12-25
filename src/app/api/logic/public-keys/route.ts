import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db, getSignedInUser } from "@/lib/logic/server";
import { rateLimit } from "@/lib/ai/rate-limit";

export const runtime = "nodejs";
const noStore = { "Cache-Control": "private, no-store" };

const KEY_PREFIXES: Record<"ed25519" | "rsa" | "ecdsa" | "webhook_pem", RegExp> = {
  ed25519: /^ssh-ed25519\s+[A-Za-z0-9+/=]{24,}/,
  rsa: /^ssh-rsa\s+[A-Za-z0-9+/=]{64,}/,
  ecdsa: /^ecdsa-sha2-nistp(?:256|384|521)\s+[A-Za-z0-9+/=]{24,}/,
  webhook_pem: /^-----BEGIN PUBLIC KEY-----[\s\S]+-----END PUBLIC KEY-----$/,
};

const CreateKey = z.object({
  label: z.string().trim().min(1).max(80),
  key_type: z.enum(["ed25519", "rsa", "ecdsa", "webhook_pem"]),
  public_key: z.string().trim().min(16).max(8192),
});

export async function GET() {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const { data } = await db
    .from("user_public_keys")
    .select("id, label, key_type, fingerprint_sha256, created_at, revoked_at")
    .eq("user_id", user.id)
    .is("revoked_at", null)
    .order("created_at", { ascending: false })
    .limit(50);

  return NextResponse.json({ keys: data ?? [] }, { headers: noStore });
}

export async function POST(request: Request) {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  if (!(await rateLimit(`logic:pubkeys:${user.id}`, 20, 60_000))) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const parsed = CreateKey.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid key details" }, { status: 422 });
  }

  const { label, key_type, public_key } = parsed.data;
  if (!KEY_PREFIXES[key_type].test(public_key)) {
    return NextResponse.json(
      { error: `Public key does not match valid ${key_type.toUpperCase()} format.` },
      { status: 422 },
    );
  }

  const fingerprint_sha256 = `SHA256:${createHash("sha256").update(public_key).digest("base64").replace(/=+$/, "")}`;

  const { data, error } = await db
    .from("user_public_keys")
    .insert({ user_id: user.id, label, key_type, public_key, fingerprint_sha256 })
    .select("id, label, key_type, fingerprint_sha256, created_at, revoked_at")
    .single();
  if (error || !data) return NextResponse.json({ error: "Could not save public key" }, { status: 500 });

  return NextResponse.json({ key: data }, { status: 201, headers: noStore });
}

export async function DELETE(request: Request) {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const id = new URL(request.url).searchParams.get("id");
  if (!id || !z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Valid key id required" }, { status: 422 });
  }

  const { error } = await db
    .from("user_public_keys")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) return NextResponse.json({ error: "The key could not be revoked and still works. Please try again." }, { status: 503 });
  return NextResponse.json({ ok: true }, { headers: noStore });
}
