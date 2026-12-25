import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";

/** The Data Retention page promises that technical logs are deleted after 90 days at the latest. */
export const LOG_RETENTION_DAYS = 90;

/**
 * Only technical logs, each with the column that says how old an entry is. Never add chats, memories or anything else of
 * Logic Super Intelligence, payments, agreements, sign-in history (3 years) or the admin audit log: they are kept on purpose.
 */
export const TECHNICAL_LOGS = {
  app_errors: "created_at",
  api_usage_logs: "created_at",
  email_attempts: "started_at",
  email_verification_codes: "created_at",
  oauth_auth_codes: "created_at",
} as const;

/** Deletes old entries and returns how many. Stops with an error when a table cannot be cleaned, so that it is noticed. */
export async function deleteOldLogs(now = new Date()): Promise<number> {
  const before = new Date(now.getTime() - LOG_RETENTION_DAYS * 86_400_000).toISOString();
  let deleted = 0;
  for (const [table, column] of Object.entries(TECHNICAL_LOGS)) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rows = await must((supabaseAdmin as any).from(table).delete().lt(column, before).select(column));
    deleted += (rows as unknown[] | null)?.length ?? 0;
  }
  return deleted;
}
