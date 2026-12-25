import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";
import type { RateCard } from "./wallet";

/** Spendable balance: prepaid + promo − held for in-flight calls (paise). */
export async function walletAvailablePaise(userId: string): Promise<number> {
  const data = await must(supabaseAdmin
    .from("credit_wallets")
    .select("prepaid_balance_paise, promo_balance_paise, reserved_paise")
    .eq("user_id", userId)
    .maybeSingle());
  if (!data) return 0;
  return Math.max(0, Number(data.prepaid_balance_paise) + Number(data.promo_balance_paise) - Number(data.reserved_paise));
}

/** Active retail rate card for a Logic model id (swift/core/prism/forge/apex). */
export async function rateCardFor(modelId: string): Promise<RateCard | null> {
  const data = await must(supabaseAdmin
    .from("api_rate_cards")
    .select("retail_input_paise_1m, retail_output_paise_1m")
    .eq("id", modelId)
    .eq("active", true)
    .maybeSingle());
  if (!data) return null;
  return { inputPaise1m: Number(data.retail_input_paise_1m), outputPaise1m: Number(data.retail_output_paise_1m) };
}

/** Hold `amountPaise` for one API call. Idempotent on `key`. */
export async function reserveWallet(userId: string, key: string, amountPaise: number, modelId: string): Promise<string | null> {
  const { data, error } = await supabaseAdmin.rpc("reserve_credits", {
    p_user_id: userId,
    p_idempotency_key: key,
    p_amount_paise: amountPaise,
    p_model_id: modelId,
  });
  const row = Array.isArray(data) ? data[0] : data;
  if (error || !row?.ok || !row.reservation_id) return null;
  return row.reservation_id as string;
}

/** Charge the actual cost (≤ the hold) and release the rest; or release it all on failure. */
export async function settleWallet(reservationId: string, actualPaise: number, releaseOnly = false): Promise<void> {
  await supabaseAdmin.rpc("settle_or_release_reservation", {
    p_reservation_id: reservationId,
    p_actual_paise: Math.max(0, Math.floor(actualPaise)),
    p_release_only: releaseOnly,
    p_description: releaseOnly ? "API call failed: hold released" : "Logic API usage",
  });
}

/** After an API charge: if auto-reload is on and the balance is low, send a one-tap top-up link (once per IST day). */
export async function maybeSendReloadReminder(userId: string, now = new Date()): Promise<boolean> {
  const { reloadReminder } = await import("./wallet");
  const w = await must(supabaseAdmin
    .from("credit_wallets")
    .select("prepaid_balance_paise, promo_balance_paise, reserved_paise, auto_reload_enabled, auto_reload_threshold_paise, auto_reload_amount_paise, auto_reload_monthly_cap_paise")
    .eq("user_id", userId)
    .maybeSingle());
  if (!w?.auto_reload_enabled) return false;
  const ist = new Date(now.getTime() + 330 * 60_000);
  const monthStart = new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), 1) - 330 * 60_000).toISOString();
  const topups = await must(supabaseAdmin
    .from("credit_ledger_entries")
    .select("amount_paise")
    .eq("user_id", userId)
    .eq("entry_type", "topup")
    .gte("created_at", monthStart)
    .limit(200));
  const decision = reloadReminder({
    enabled: true,
    availablePaise: Number(w.prepaid_balance_paise) + Number(w.promo_balance_paise) - Number(w.reserved_paise),
    thresholdPaise: Number(w.auto_reload_threshold_paise ?? 0),
    amountPaise: Number(w.auto_reload_amount_paise ?? 0),
    monthlyCapPaise: Number(w.auto_reload_monthly_cap_paise ?? 0),
    toppedUpThisMonthPaise: (topups ?? []).reduce((sum, t) => sum + Number(t.amount_paise), 0),
  });
  if (!decision.send) return false;
  const { data: u } = await supabaseAdmin.auth.admin.getUserById(userId);
  const rupees = decision.amountPaise / 100;
  const { dispatchUserNotification } = await import("@/lib/notifications/dispatch");
  const res = await dispatchUserNotification({
    userId,
    email: u?.user?.email ?? null,
    category: "billing_quota",
    title: "Your Logic Console balance is low",
    body: `Your API wallet is below your auto-reload threshold. Tap to add ₹${rupees.toLocaleString("en-IN")} so your API calls keep running.`,
    href: `/console/billing/add-funds?amount=${rupees}`,
    idempotencyKey: `wallet-reload:${userId}:${ist.toISOString().slice(0, 10)}`,
  });
  return res.dispatched;
}
