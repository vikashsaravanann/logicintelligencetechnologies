export type NotificationCategory =
  | "ai_completion"
  | "scheduled_tasks"
  | "billing_quota"
  | "support_updates"
  | "security_alerts"
  | "product_updates"
  | "system";

export type NotificationPrefsRow = {
  user_id: string;
  desktop_enabled: boolean;
  web_push_enabled: boolean;
  email_enabled: boolean;
  sound_enabled: boolean;
  badge_enabled: boolean;
  ai_completion: boolean;
  scheduled_tasks: boolean;
  billing_quota: boolean;
  support_updates: boolean;
  security_alerts: boolean;
  product_updates: boolean;
  quiet_hours_enabled: boolean;
  quiet_start: string;
  quiet_end: string;
  timezone: string;
  hide_lockscreen_preview?: boolean;
  desktop_permission: "default" | "granted" | "denied";
  web_permission: "default" | "granted" | "denied";
};

export const DEFAULT_NOTIFICATION_PREFS: Omit<NotificationPrefsRow, "user_id"> = {
  desktop_enabled: true,
  web_push_enabled: true,
  email_enabled: true,
  sound_enabled: true,
  badge_enabled: true,
  ai_completion: true,
  scheduled_tasks: true,
  billing_quota: true,
  support_updates: true,
  security_alerts: true,
  product_updates: false,
  quiet_hours_enabled: false,
  quiet_start: "22:00",
  quiet_end: "08:00",
  timezone: "Asia/Kolkata",
  hide_lockscreen_preview: false,
  desktop_permission: "default",
  web_permission: "default",
};

/** Returns whether Quiet Hours are currently active in the user's configured timezone. */
export function isWithinQuietHours(
  prefs: Pick<NotificationPrefsRow, "quiet_hours_enabled" | "quiet_start" | "quiet_end" | "timezone">,
  now = new Date(),
): boolean {
  if (!prefs.quiet_hours_enabled) return false;
  try {
    const fmt = new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: prefs.timezone || "Asia/Kolkata",
    });
    const parts = fmt.format(now).split(":");
    const curMin = Number(parts[0]) * 60 + Number(parts[1]);
    const [sh, sm] = prefs.quiet_start.split(":").map(Number);
    const [eh, em] = prefs.quiet_end.split(":").map(Number);
    const startMin = sh * 60 + sm;
    const endMin = eh * 60 + em;
    if (startMin === endMin) return false;
    if (startMin < endMin) return curMin >= startMin && curMin < endMin;
    return curMin >= startMin || curMin < endMin;
  } catch {
    return false;
  }
}
