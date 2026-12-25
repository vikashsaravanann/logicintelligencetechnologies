import { NextResponse } from "next/server";
import { z } from "zod";
import { db, getSignedInUser } from "@/lib/logic/server";
import {
  DEFAULT_NOTIFICATION_PREFS,
  dispatchUserNotification,
  getUserNotificationPrefs,
} from "@/lib/notifications/dispatch";
import { rateLimit } from "@/lib/ai/rate-limit";

export const runtime = "nodejs";

const noStore = { "Cache-Control": "private, no-store" };

const PatchPrefs = z
  .object({
    desktop_enabled: z.boolean(),
    web_push_enabled: z.boolean(),
    email_enabled: z.boolean(),
    sound_enabled: z.boolean(),
    badge_enabled: z.boolean(),
    ai_completion: z.boolean(),
    scheduled_tasks: z.boolean(),
    billing_quota: z.boolean(),
    support_updates: z.boolean(),
    security_alerts: z.boolean(),
    product_updates: z.boolean(),
    quiet_hours_enabled: z.boolean(),
    quiet_start: z.string().regex(/^([01][0-9]|2[0-3]):[0-5][0-9]$/),
    quiet_end: z.string().regex(/^([01][0-9]|2[0-3]):[0-5][0-9]$/),
    timezone: z.string().trim().min(1).max(64),
    hide_lockscreen_preview: z.boolean(),
    desktop_permission: z.enum(["default", "granted", "denied"]),
    web_permission: z.enum(["default", "granted", "denied"]),
  })
  .partial()
  .strict();

export async function GET() {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const [preferences, { data: notifications }] = await Promise.all([
    getUserNotificationPrefs(user.id),
    db
      .from("user_notifications")
      .select("id, category, title, body, href, delivered_channels, read_at, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(30),
  ]);

  const list = notifications ?? [];
  const unreadCount = list.filter((n: { read_at: string | null }) => !n.read_at).length;
  return NextResponse.json({ preferences, notifications: list, unreadCount }, { headers: noStore });
}

export async function PATCH(request: Request) {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const parsed = PatchPrefs.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid notification preferences" }, { status: 422 });
  }

  const current = await getUserNotificationPrefs(user.id);
  const next = {
    ...DEFAULT_NOTIFICATION_PREFS,
    ...current,
    ...parsed.data,
    // Security alerts remain enabled for account safety.
    security_alerts: true,
    user_id: user.id,
    updated_at: new Date().toISOString(),
  };

  const { error } = await db
    .from("user_notification_preferences")
    .upsert(next, { onConflict: "user_id" });
  if (error) {
    return NextResponse.json({ error: "Could not save notification preferences" }, { status: 500 });
  }

  if (parsed.data.product_updates !== undefined && user.email) {
    const email = user.email.toLowerCase();
    const now = new Date().toISOString();
    let subscription: { error: unknown };
    if (parsed.data.product_updates) {
      subscription = await db.from("newsletter_subscribers").upsert(
        {
          email,
          subscribed_at: now,
          unsubscribed_at: null,
          consent_source: "settings",
          consent_page: "/settings/notifications",
          double_opt_in_status: "confirmed",
          confirmed_at: now,
          updated_at: now,
        },
        { onConflict: "email" },
      );
    } else {
      subscription = await db
        .from("newsletter_subscribers")
        .update({ unsubscribed_at: now, updated_at: now })
        .eq("email", email);
    }
    if (subscription.error) return NextResponse.json({ error: "Your newsletter choice could not be saved. Please try again." }, { status: 503 });
  }

  return NextResponse.json({ preferences: next }, { headers: noStore });
}

const PostAction = z.discriminatedUnion("action", [
  z.object({ action: z.literal("test") }),
  z.object({ action: z.literal("mark_read"), id: z.string().uuid().optional() }),
  z.object({ action: z.literal("delete"), id: z.string().uuid() }),
  z.object({ action: z.literal("delete_all") }),
]);

export async function POST(request: Request) {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  if (!(await rateLimit(`logic:notif:${user.id}`, 40, 60_000))) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const parsed = PostAction.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid action" }, { status: 422 });

  if (parsed.data.action === "test") {
    const res = await dispatchUserNotification({
      userId: user.id,
      email: user.email,
      category: "system",
      title: "Logic Super Intelligence — Test Alert",
      body: "Desktop & web notifications are active and connected cleanly to your account.",
      href: "/settings/notifications",
    });
    return NextResponse.json({ ok: true, ...res }, { headers: noStore });
  }

  if (parsed.data.action === "delete") {
    const { error } = await db.from("user_notifications").delete().eq("user_id", user.id).eq("id", parsed.data.id);
    if (error) return NextResponse.json({ error: "Could not delete the notification" }, { status: 503 });
    return NextResponse.json({ ok: true }, { headers: noStore });
  }

  if (parsed.data.action === "delete_all") {
    const { error } = await db.from("user_notifications").delete().eq("user_id", user.id);
    if (error) return NextResponse.json({ error: "Could not delete the notifications" }, { status: 503 });
    return NextResponse.json({ ok: true }, { headers: noStore });
  }

  const now = new Date().toISOString();
  const q = db.from("user_notifications").update({ read_at: now }).eq("user_id", user.id);
  if (parsed.data.id) await q.eq("id", parsed.data.id);
  else await q.is("read_at", null);
  return NextResponse.json({ ok: true }, { headers: noStore });
}

/** Delete one notification (`?id=<uuid>`) or clear all (`?all=1`). Scoped strictly by `user_id`. */
export async function DELETE(request: Request) {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const url = new URL(request.url);
  const queryId = url.searchParams.get("id");
  const allFlag = url.searchParams.get("all") === "1" || url.searchParams.get("all") === "true";

  if (allFlag) {
    const { error } = await db.from("user_notifications").delete().eq("user_id", user.id);
    if (error) return NextResponse.json({ error: "Could not clear notifications" }, { status: 500 });
    return NextResponse.json({ ok: true, unreadCount: 0 }, { headers: noStore });
  }

  let rawId = queryId;
  let bodyAll = false;
  if (!rawId) {
    const body = (await request.json().catch(() => null)) as { id?: string; all?: boolean } | null;
    rawId = body?.id ?? null;
    bodyAll = body?.all === true;
  }

  if (bodyAll) {
    const { error } = await db.from("user_notifications").delete().eq("user_id", user.id);
    if (error) return NextResponse.json({ error: "Could not clear notifications" }, { status: 500 });
    return NextResponse.json({ ok: true, unreadCount: 0 }, { headers: noStore });
  }

  const parsedId = z.string().uuid().safeParse(rawId);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Valid notification id or all=1 required" }, { status: 422 });
  }

  const { error } = await db
    .from("user_notifications")
    .delete()
    .eq("user_id", user.id)
    .eq("id", parsedId.data);

  if (error) return NextResponse.json({ error: "Could not delete notification" }, { status: 500 });
  return NextResponse.json({ ok: true }, { headers: noStore });
}
