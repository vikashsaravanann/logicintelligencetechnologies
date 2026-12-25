import { inBackground } from "@/lib/ops/background";
import "server-only";
import { createElement } from "react";
import { db } from "@/lib/logic/server";
import { sendEmail } from "@/lib/email/send-email";
import { sendWebPushMessage, type PushSubscriptionInput } from "./web-push";
import OperationalNoticeEmail from "../../../emails/operational-notice-email";
import {
  DEFAULT_NOTIFICATION_PREFS,
  isWithinQuietHours,
  type NotificationCategory,
  type NotificationPrefsRow,
} from "./shared";

export { DEFAULT_NOTIFICATION_PREFS, isWithinQuietHours, type NotificationCategory, type NotificationPrefsRow };

export async function getUserNotificationPrefs(userId: string): Promise<NotificationPrefsRow> {
  const { data } = await db
    .from("user_notification_preferences")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  return { user_id: userId, ...DEFAULT_NOTIFICATION_PREFS, ...(data ?? {}) };
}

/** Central delivery gate: checks category toggles + Quiet Hours, records notification, optionally emails. */
export async function dispatchUserNotification(input: {
  userId: string;
  email?: string | null;
  category: NotificationCategory;
  title: string;
  body: string;
  href?: string | null;
  idempotencyKey?: string;
  awaitWebPushDelivery?: boolean;
  pushTag?: string;
}): Promise<{ dispatched: boolean; silent: boolean; channels: string[]; id?: string }> {
  const prefs = await getUserNotificationPrefs(input.userId);
  if (input.category !== "system" && input.category !== "security_alerts" && !prefs[input.category]) {
    return { dispatched: false, silent: true, channels: [] };
  }

  const quiet = isWithinQuietHours(prefs) && input.category !== "security_alerts";
  const channels: string[] = ["in_app"];
  if (!quiet && prefs.desktop_enabled) channels.push("desktop");
  if (!quiet && prefs.web_push_enabled) channels.push("web_push");
  if (prefs.email_enabled && input.email && (input.category === "support_updates" || input.category === "security_alerts" || input.category === "billing_quota")) {
    channels.push("email");
  }

  const awaitWebPushDelivery = input.awaitWebPushDelivery === true;
  const { data, error } = await db
    .from("user_notifications")
    .insert({
      user_id: input.userId,
      dedupe_key: input.idempotencyKey ?? null,
      category: input.category,
      title: input.title.slice(0, 140),
      body: input.body.slice(0, 500),
      href: input.href?.slice(0, 300) ?? null,
      delivered_channels: awaitWebPushDelivery ? channels.filter((channel) => channel !== "web_push") : channels,
    })
    .select("id")
    .maybeSingle();

  let notificationId = data?.id;
  let duplicate = false;
  if (error?.code === "23505" && input.idempotencyKey) {
    if (!awaitWebPushDelivery || !channels.includes("web_push")) {
      return { dispatched: false, silent: true, channels: [] };
    }

    const { data: existing, error: lookupError } = await db
      .from("user_notifications")
      .select("id")
      .eq("user_id", input.userId)
      .eq("dedupe_key", input.idempotencyKey)
      .maybeSingle();
    if (lookupError || !existing) throw new Error("Could not resolve notification retry");
    notificationId = existing.id;
    duplicate = true;
  }
  if (error && !duplicate) throw new Error("Could not persist user notification");
  if (!notificationId) throw new Error("Could not resolve persisted user notification");

  const to = input.email;
  if (!duplicate && channels.includes("email") && to) {
    inBackground(() => sendEmail({
      to,
      from: "noReply",
      subject: input.title.slice(0, 120),
      react: createElement(OperationalNoticeEmail, {
        title: input.title,
        text: input.body,
        preview: input.body.slice(0, 120),
      }),
      category: "transactional",
      eventType: "transactional",
      templateKey: `notification_${input.category}`,
    }));
  }

  if (channels.includes("web_push")) {
    const deliverWebPush = async () => {
      const { data: tokens, error: tokenError } = await db
        .from("user_push_tokens")
        .select("id, endpoint_or_token, subscription_json")
        .eq("user_id", input.userId)
        .eq("platform", "web_push");
      if (tokenError) {
        if (awaitWebPushDelivery) throw new Error("Could not load web push subscriptions");
        return;
      }
      if (!tokens?.length) return false;
      const masked = Boolean(prefs.hide_lockscreen_preview);
      let delivered = false;
      await Promise.all(
        tokens.map(async (row: { id: string; endpoint_or_token: string; subscription_json: unknown }) => {
          const sub = (row.subscription_json ?? { endpoint: row.endpoint_or_token }) as PushSubscriptionInput;
          let res: Awaited<ReturnType<typeof sendWebPushMessage>>;
          try {
            res = await sendWebPushMessage(sub, {
              title: masked ? "Logic Super Intelligence" : input.title.slice(0, 140),
              body: masked
                ? "You have a new update — open to view securely."
                : input.body.slice(0, 260),
              href: input.href ?? "/logic/new",
              tag: input.pushTag ?? `lit-${input.category}`,
              masked,
            });
          } catch (deliveryError) {
            if (awaitWebPushDelivery) throw deliveryError;
            return;
          }
          if (res.expired) {
            await db.from("user_push_tokens").delete().eq("id", row.id);
          } else if (res.ok) {
            delivered = true;
          } else if (awaitWebPushDelivery) {
            throw new Error("Web push provider rejected notification");
          }
        }),
      );
      if (awaitWebPushDelivery && delivered) {
        const { error: updateError } = await db
          .from("user_notifications")
          .update({ delivered_channels: channels })
          .eq("id", notificationId)
          .eq("user_id", input.userId);
        if (updateError) throw new Error("Could not record web push delivery");
      }
      return delivered;
    };

    if (awaitWebPushDelivery) {
      await deliverWebPush();
    } else {
      inBackground(() => deliverWebPush());
    }
  }

  return {
    dispatched: !duplicate || awaitWebPushDelivery,
    silent: quiet,
    channels,
    id: notificationId,
  };
}
