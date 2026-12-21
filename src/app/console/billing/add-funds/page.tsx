import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { db, getSignedInUser, usageLimitsFor } from "@/lib/logic/server";
import { TOPUP_MAX_RUPEES, TOPUP_MIN_RUPEES, TOPUP_PACKS_RUPEES } from "@/lib/billing/wallet";
import { AddFundsClient, type LedgerRow, type RateRow } from "./AddFundsClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Add funds — Logic Console | Logic Intelligence Technologies",
  robots: { index: false, follow: false },
  alternates: { canonical: "/console/billing/add-funds" },
};

export default async function AddFundsPage({ searchParams }: { searchParams: Promise<{ added?: string; amount?: string }> }) {
  const user = await getSignedInUser();
  if (!user) redirect("/login?next=/console/billing/add-funds");
  const { added, amount } = await searchParams;

  const [quota, walletRes, ledgerRes, ratesRes, lastOrderRes] = await Promise.all([
    usageLimitsFor(user),
    db
      .from("credit_wallets")
      .select("prepaid_balance_paise, promo_balance_paise, reserved_paise, auto_reload_enabled, auto_reload_threshold_paise, auto_reload_amount_paise, auto_reload_monthly_cap_paise")
      .eq("user_id", user.id)
      .maybeSingle(),
    db
      .from("credit_ledger_entries")
      .select("id, entry_type, amount_paise, balance_after_paise, description, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(25),
    db
      .from("api_rate_cards")
      .select("id, display_name, retail_input_paise_1m, retail_output_paise_1m")
      .eq("active", true)
      .order("retail_output_paise_1m"),
    // Pre-fill the mobile number Cashfree needs from this user's last checkout.
    db
      .from("payment_orders")
      .select("customer_phone")
      .eq("customer_email", (user.email ?? "").toLowerCase())
      .not("customer_phone", "is", null)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  const w = walletRes.data as Record<string, number | boolean | null> | null;
  const n = (v: unknown) => Number(v ?? 0);
  const balancePaise = Math.max(0, n(w?.prepaid_balance_paise) + n(w?.promo_balance_paise) - n(w?.reserved_paise));

  return (
    <AddFundsClient
      email={user.email ?? ""}
      defaultName={(user.user_metadata?.full_name as string | undefined) ?? (user.user_metadata?.name as string | undefined) ?? ""}
      defaultPhone={String((lastOrderRes.data as { customer_phone?: string } | null)?.customer_phone ?? "")}
      planName={quota.planName}
      balancePaise={balancePaise}
      heldPaise={n(w?.reserved_paise)}
      justAdded={added === "1"}
      initialRupees={amount && /^\d{3,6}$/.test(amount) ? amount : undefined}
      packs={TOPUP_PACKS_RUPEES}
      minRupees={TOPUP_MIN_RUPEES}
      maxRupees={TOPUP_MAX_RUPEES}
      autoReload={{
        enabled: Boolean(w?.auto_reload_enabled),
        thresholdRupees: Math.round(n(w?.auto_reload_threshold_paise ?? 20_000) / 100),
        amountRupees: Math.round(n(w?.auto_reload_amount_paise ?? 100_000) / 100),
        monthlyCapRupees: Math.round(n(w?.auto_reload_monthly_cap_paise ?? 500_000) / 100),
      }}
      ledger={(ledgerRes.data ?? []) as LedgerRow[]}
      rates={((ratesRes.data ?? []) as Array<Record<string, unknown>>).map((r) => ({
        id: String(r.id),
        name: String(r.display_name),
        inputPaise1m: Number(r.retail_input_paise_1m),
        outputPaise1m: Number(r.retail_output_paise_1m),
      })) as RateRow[]}
    />
  );
}
