import "server-only";
import { db } from "@/lib/logic/server";
import { notifyQuotaResetAvailable } from "./orchestrator";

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
