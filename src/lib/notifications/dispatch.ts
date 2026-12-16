import "server-only";
import { createElement } from "react";
import { db } from "@/lib/logic/server";
import { sendEmail } from "@/lib/email/send-email";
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

  const { data } = await db
    .from("user_notifications")
    .insert({
      user_id: input.userId,
      category: input.category,
      title: input.title.slice(0, 140),
      body: input.body.slice(0, 500),
      href: input.href?.slice(0, 300) ?? null,
      delivered_channels: channels,
    })
    .select("id")
    .maybeSingle();

  if (channels.includes("email") && input.email) {
    void sendEmail({
      to: input.email,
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
    }).catch(() => undefined);
  }

  return { dispatched: true, silent: quiet, channels, id: data?.id };
}
