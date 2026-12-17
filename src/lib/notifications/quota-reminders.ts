import "server-only";
import { db } from "@/lib/logic/server";
import { notifyQuotaResetAvailable } from "./orchestrator";

export async function processQuotaResetReminder(input: {
  userId: string;
  resetsAt: string;
}): Promise<"sent" | "not_due" | "already_sent"> {
  const { data: row, error: lookupError } = await db
    .from("quota_reset_reminders")
    .select("id, resets_at")
    .eq("user_id", input.userId)
    .eq("resets_at", input.resetsAt)
    .is("sent_at", null)
    .maybeSingle();
  if (lookupError) throw lookupError;
  if (!row) return "already_sent";
  if (new Date(row.resets_at).getTime() > Date.now()) return "not_due";

  const sentAt = new Date().toISOString();
  const { data: claimed, error: claimError } = await db
    .from("quota_reset_reminders")
    .update({ sent_at: sentAt })
    .eq("id", row.id)
    .is("sent_at", null)
    .select("id")
    .maybeSingle();
  if (claimError) throw claimError;
  if (!claimed) return "already_sent";

  try {
    await notifyQuotaResetAvailable({ userId: input.userId });
  } catch (error) {
    await db
      .from("quota_reset_reminders")
      .update({ sent_at: null })
      .eq("id", row.id)
      .eq("sent_at", sentAt);
    throw error;
  }
  return "sent";
}

/**
 * Processes due `quota_reset_reminders` rows where `resets_at <= now` and `sent_at IS NULL`.
 * Safe to invoke from cron endpoints; best-effort per row.
 */
export async function processDueQuotaResetReminders(): Promise<number> {
  const nowIso = new Date().toISOString();
  const { data: due } = await db
    .from("quota_reset_reminders")
    .select("id, user_id")
    .is("sent_at", null)
    .lte("resets_at", nowIso)
    .limit(50);

  if (!due?.length) return 0;

  let sent = 0;
  for (const row of due as { id: string; user_id: string }[]) {
    const { data: claimed } = await db
      .from("quota_reset_reminders")
      .update({ sent_at: new Date().toISOString() })
      .eq("id", row.id)
      .is("sent_at", null)
      .select("id")
      .maybeSingle();
    if (!claimed) continue;

    await notifyQuotaResetAvailable({ userId: row.user_id }).catch(() => undefined);
    sent += 1;
  }
  return sent;
}
