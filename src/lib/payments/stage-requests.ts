import { GST_RATE_BPS } from "@/config/tax";
import "server-only";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { calculateEngagementFinancials } from "@/lib/engagements/financials";
import { createPaymentRequest } from "@/lib/payments/db";
import type { EngagementPaymentRequest } from "@/types/payments";

export type PaymentStage = "initial-invoice" | "final-payment";

const STAGE_NUMBER: Record<PaymentStage, 6 | 11> = {
  "initial-invoice": 6,
  "final-payment": 11,
};

interface EngagementLike {
  id: string;
  engagement_ref: string;
  proposal_id?: string | null;
  client_id?: string | null;
  metadata?: unknown;
}

/**
 * Agreed price (after discount, before GST), read only from the record that LIT keeps.
 * Data a client can send is never used. Returns 0 when the project has not been priced yet,
 * so we never invent an amount.
 */
function contractSubtotal(engagement: EngagementLike): number {
  const meta = (engagement.metadata ?? {}) as Record<string, unknown>;
  if (meta.paid_in_full === true) return 0;
  return calculateEngagementFinancials(meta.contract_subtotal ?? meta.subtotal ?? 0, {
    discountAmount: typeof meta.discount_amount === "number" ? meta.discount_amount : 0,
  }).taxableSubtotal;
}

/**
 * Finds the open payment request for an engagement stage, or creates one
 * (50% advance at stage 6, the remaining 50% at stage 11). Returns null when
 * the engagement has no agreed price yet.
 */
export async function ensureStagePaymentRequest(
  engagement: EngagementLike,
  stage: PaymentStage
): Promise<EngagementPaymentRequest | null> {
  const stageNumber = STAGE_NUMBER[stage];

  const { data: existing } = await supabaseAdmin
    .from("engagement_payment_requests")
    .select("*")
    .eq("engagement_id", engagement.id)
    .eq("stage_number", stageNumber)
    .not("status", "in", "(cancelled,rejected)")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (existing) {
    const row = existing as EngagementPaymentRequest;
    // Unpaid links expire; issue a fresh one rather than show a dead link.
    const expired = row.status !== "approved" && new Date(row.expires_at).getTime() < Date.now();
    if (!expired) return row;
    await supabaseAdmin.from("engagement_payment_requests").update({ status: "cancelled" }).eq("id", row.id);
  }

  const subtotal = contractSubtotal(engagement);
  if (subtotal <= 0) return null;

  const financials = calculateEngagementFinancials(subtotal);
  // The two halves always add up to the whole price, also for an odd number of paise.
  const wholePaise = Math.round(subtotal * 100);
  const halfPaise = stage === "initial-invoice" ? Math.floor(wholePaise / 2) : wholePaise - Math.floor(wholePaise / 2);

  const created = await createPaymentRequest({
    proposalId: engagement.proposal_id ?? null,
    clientId: null,
    stageNumber,
    milestoneTitle:
      stage === "initial-invoice"
        ? `Advance payment (50%) — ${engagement.engagement_ref}`
        : `Final payment (50%) — ${engagement.engagement_ref}`,
    subtotalPaise: halfPaise,
    gstRateBps: financials.gstApplicable ? GST_RATE_BPS : 0,
    expiresInDays: 14,
  });

  await supabaseAdmin
    .from("engagement_payment_requests")
    .update({ engagement_id: engagement.id })
    .eq("id", created.id);

  return created;
}
