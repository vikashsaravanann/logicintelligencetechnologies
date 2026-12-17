import { NextResponse } from "next/server";
import { z } from "zod";
import { db, getSignedInUser } from "@/lib/logic/server";
import { rateLimit } from "@/lib/ai/rate-limit";

export const runtime = "nodejs";
const noStore = { "Cache-Control": "private, no-store" };

const SubscribeSchema = z.object({
  platform: z.enum(["web_push", "fcm_android", "apns_ios", "tauri_desktop"]),
  endpointOrToken: z.string().trim().min(6).max(2048),
  subscription: z.record(z.string(), z.unknown()).optional(),
  deviceLabel: z.string().trim().max(120).optional(),
});

export async function GET() {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const vapidPublicKey =
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() || process.env.VAPID_PUBLIC_KEY?.trim() || null;

  return NextResponse.json({ vapidPublicKey }, { headers: noStore });
}

export async function POST(request: Request) {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  if (!(await rateLimit(`push:sub:${user.id}`, 30, 60_000))) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const parsed = SubscribeSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid push subscription payload" }, { status: 422 });
  }

  const { platform, endpointOrToken, subscription, deviceLabel } = parsed.data;
  const { error } = await db
    .from("user_push_tokens")
    .upsert(
      {
        user_id: user.id,
        platform,
        endpoint_or_token: endpointOrToken,
        subscription_json: subscription ?? {},
        device_label: deviceLabel ?? null,
        last_seen_at: new Date().toISOString(),
      },
      { onConflict: "user_id,endpoint_or_token" },
    );

  if (error) {
    return NextResponse.json({ error: "Failed to save push subscription" }, { status: 500 });
  }

  return NextResponse.json({ ok: true }, { headers: noStore });
}

export async function DELETE(request: Request) {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { endpointOrToken?: string } | null;
  if (!body?.endpointOrToken) {
    return NextResponse.json({ error: "Missing endpointOrToken" }, { status: 400 });
  }

  await db
    .from("user_push_tokens")
    .delete()
    .eq("user_id", user.id)
    .eq("endpoint_or_token", body.endpointOrToken);

  return NextResponse.json({ ok: true }, { headers: noStore });
}
