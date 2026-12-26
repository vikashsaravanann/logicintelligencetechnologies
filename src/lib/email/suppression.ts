import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";
import { isSupabaseLive } from "./config";
import { normalizeEmail, isValidEmail } from "./validation";
import { emailLog, maskEmail } from "./logger";
import { indiaToday } from "@/lib/leads-sheet/logic";

export type SuppressionReason =
  | "unsubscribe"
  | "bounce"
  | "complaint"
  | "manual"
  | "invalid";

/**
 * Is this address on the stop list? One list for everything: email_suppressions.
 */
export async function isSuppressed(
  email: string,
  category: "marketing" | "transactional" | "security" | "operational"
): Promise<boolean> {
  if (category === "security") return false;
  const normalized = normalizeEmail(email);
  if (!isValidEmail(normalized) || !isSupabaseLive()) return false;

  try {
    const { data, error } = await supabaseAdmin
      .from("email_suppressions")
      .select("reason")
      .eq("email", normalized)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return false;
    if (category === "marketing") return true;
    return data.reason === "bounce" || data.reason === "complaint" || data.reason === "invalid";
  } catch (err) {
    emailLog("warn", "suppression_lookup_failed", {
      recipient: maskEmail(normalized),
      message: err instanceof Error ? err.message : String(err),
    });
    // Marketing waits until it is certain that the person has not unsubscribed. A receipt or a sign-in email still goes out.
    return category === "marketing";
  }
}

/** Stops an address in every list. False when it could not be saved: then nobody may be told that it is done. */
export async function suppressEmail(
  email: string,
  reason: SuppressionReason,
  source = "app"
): Promise<boolean> {
  const normalized = normalizeEmail(email);
  if (!isValidEmail(normalized) || !isSupabaseLive()) return false;
  try {
    await must(supabaseAdmin.from("email_suppressions").upsert(
      {
        email: normalized,
        reason,
        source,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "email" }
    ));

    // The leads sheet in Admin shows the same: nobody writes there again.
    if (reason !== "invalid") {
      const answer = reason === "bounce" ? "Came back" : "No";
      const change = supabaseAdmin.from("outreach_leads").update({ answer, answer_on: indiaToday() }).eq("email", normalized);
      const { error } = await (answer === "No" ? change : change.is("answer", null));
      // The stop list above is what counts; the sheet is only a view of it.
      if (error) emailLog("warn", "leads_sheet_not_updated", { recipient: maskEmail(normalized), message: error.message });
    }

    try {
      await supabaseAdmin
        .from("contact_leads")
        .update({
          communication_status: reason === "unsubscribe" ? "UNSUBSCRIBED" : reason.toUpperCase(),
        })
        .eq("email", normalized);
    } catch {
      // Non-fatal if contact_leads doesn't have matching row
    }

    if (reason === "unsubscribe") {
      await must(supabaseAdmin
        .from("newsletter_subscribers")
        .update({ unsubscribed_at: new Date().toISOString() })
        .eq("email", normalized));
      await must(supabaseAdmin
        .from("profiles")
        .update({ unsubscribed_at: new Date().toISOString() })
        .eq("email", normalized));
    }
    return true;
  } catch (err) {
    emailLog("error", "suppress_failed", {
      recipient: maskEmail(normalized),
      message: err instanceof Error ? err.message : String(err),
    });
    return false;
  }
}

export async function canSubscribe(email: string): Promise<{
  ok: boolean;
  message?: string;
}> {
  const normalized = normalizeEmail(email);
  if (!isValidEmail(normalized)) return { ok: false, message: "Enter a valid email address." };
  if (!isSupabaseLive()) return { ok: true };
  try {
    const { data } = await supabaseAdmin
      .from("email_suppressions")
      .select("reason")
      .eq("email", normalized)
      .maybeSingle();
    if (!data) return { ok: true };
    if (data.reason === "unsubscribe") return { ok: true };
    return { ok: false, message: "This address cannot be subscribed." };
  } catch {
    return { ok: true };
  }
}
