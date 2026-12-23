import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { cleanErrorMessage, failureAlertKey } from "./failure-pure";

/**
 * Record a failure in LIT's own log (Vercel Hobby keeps logs for an hour only)
 * and alert the founder on WhatsApp, at most once per area per hour.
 * Never throws: a broken logger must not break the caller.
 */
export async function recordFailure(area: string, error: unknown, now = new Date()): Promise<void> {
  const message = cleanErrorMessage(error);
  try {
    await supabaseAdmin.from("app_errors").insert({ area, message });
    const { notifyFounder } = await import("@/lib/omnichannel/founder");
    await notifyFounder({ kind: "failure", area, message }, failureAlertKey(area, now));
  } catch {
    // logging must never take the caller down
  }
}
