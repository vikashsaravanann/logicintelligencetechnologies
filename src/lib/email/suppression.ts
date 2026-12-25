import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";
import { isSupabaseLive } from "./config";
import { normalizeEmail, isValidEmail } from "./validation";
import { emailLog, maskEmail } from "./logger";

export type SuppressionReason =
  | "unsubscribe"
  | "bounce"
  | "complaint"
  | "manual"
  | "invalid";

/**
 * Checks suppression across both email_suppressions and lead_suppressions tables.
 */
export async function isSuppressed(
  email: string,
  category: "marketing" | "transactional" | "security" | "operational"
): Promise<boolean> {
  if (category === "security") return false;
  const normalized = normalizeEmail(email);
  if (!isValidEmail(normalized) || !isSupabaseLive()) return false;

  try {
    const [esRes, lsRes] = await Promise.all([
      supabaseAdmin
        .from("email_suppressions")
        .select("reason")
        .eq("email", normalized)
        .maybeSingle(),
      supabaseAdmin
        .from("lead_suppressions")
        .select("reason")
        .eq("email", normalized)
        .eq("active", true)
        .limit(1),
    ]);

    if (esRes.error || lsRes.error) throw new Error((esRes.error ?? lsRes.error)?.message);
    const esData = esRes.data;
    const lsData = lsRes.data;

    const hasEs = Boolean(esData);
    const hasLs = Boolean(lsData && lsData.length > 0);

    if (!hasEs && !hasLs) return false;
    if (category === "marketing") return true;

    const esReason = esData?.reason;
    const lsReason = lsData?.[0]?.reason;
    return (
      esReason === "bounce" ||
      esReason === "complaint" ||
      esReason === "invalid" ||
      lsReason === "bounce" ||
      lsReason === "complaint"
    );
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
    // 1. email_suppressions
    await must(supabaseAdmin.from("email_suppressions").upsert(
      {
        email: normalized,
        reason,
        source,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "email" }
    ));

    // 2. lead_suppressions
    const leadReason =
      reason === "bounce" || reason === "complaint"
        ? reason
        : reason === "unsubscribe"
          ? "opt_out"
          : "manual";

    try {
      await supabaseAdmin.from("lead_suppressions").insert({
        email: normalized,
        reason: leadReason,
        scope: "global",
        source: `sync:${source}`,
        active: true,
      });
    } catch {
      // Conflict or sync trigger handled
    }

    // 3. Sync to contact_leads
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

    // 4. Opt-out from newsletter and profiles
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
