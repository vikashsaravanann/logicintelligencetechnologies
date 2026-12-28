import "server-only";
import { GST_RATE_BPS } from "@/config/tax";
import { calculateEngagementFinancials } from "@/lib/engagements/financials";
import { createPaymentRequest } from "@/lib/payments/db";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { exactIlike } from "@/lib/supabase/exact-ilike";
import { must } from "@/lib/supabase/read";
import type { EngagementPaymentRequest } from "@/types/payments";

export type PaymentStage = "initial-invoice" | "final-payment";
const STEP: Record<PaymentStage, 4 | 8> = { "initial-invoice": 4, "final-payment": 8 };
export const stageOfRequest = (stepNumber: number): PaymentStage => (stepNumber === STEP["final-payment"] ? "final-payment" : "initial-invoice");

interface EngagementLike {
  id: string;
  engagement_ref: string;
  proposal_id?: string | null;
  client_id?: string | null;
  contact_email?: string;
  project_title?: string;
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

/** The two halves in paise, before GST. Together they are always the whole price, also for an odd number of paise. */
export function halvesOf(engagement: EngagementLike): { first: number; second: number } | null {
  const whole = Math.round(contractSubtotal(engagement) * 100), first = Math.floor(whole / 2);
  return whole > 0 ? { first, second: whole - first } : null;
}

/**
 * What the client has paid for his enquiry (₹199) and gets back in the first half. Each enquiry belongs to one project
 * for ever: the one that it opened, or the first project of the same address. So it is never taken off twice.
 */
export async function enquiryCredit(engagement: EngagementLike): Promise<number> {
  const paid = () => supabaseAdmin.from("payment_orders").select("id, base_paise").eq("purpose", "project_enquiry").eq("status", "paid");
  if (engagement.contact_email) {
    const open = ((await must(paid().is("engagement_id", null).ilike("customer_email", exactIlike(engagement.contact_email.trim().toLowerCase())).limit(10))) ?? []) as { id: string }[];
    if (open.length) await must(supabaseAdmin.from("payment_orders").update({ engagement_id: engagement.id }).in("id", open.map((o) => o.id)).is("engagement_id", null));
  }
  const mine = ((await must(paid().eq("engagement_id", engagement.id).limit(10))) ?? []) as { base_paise: number }[];
  return mine.reduce((sum, o) => sum + Number(o.base_paise), 0);
}

const openRequest = async (engagementId: string, stage: PaymentStage) =>
  (await must(
    supabaseAdmin.from("engagement_payment_requests").select("*").eq("engagement_id", engagementId).eq("stage_number", STEP[stage]).not("status", "in", "(cancelled,rejected)").order("created_at", { ascending: false }).limit(1).maybeSingle(),
  )) as EngagementPaymentRequest | null;
/** The request of a half, without making one. */
export const findStagePaymentRequest = openRequest;

/**
 * Finds the open payment request of a half, or makes one. Returns null when the project has no agreed price yet.
 */
export async function ensureStagePaymentRequest(engagement: EngagementLike, stage: PaymentStage): Promise<EngagementPaymentRequest | null> {
  const halves = halvesOf(engagement);
  if (!halves) return null;
  const existing = await openRequest(engagement.id, stage), half = stage === "initial-invoice" ? halves.first : halves.second;
  if (existing) {
    // Unpaid links expire: a fresh one is better than a dead one. And a link never asks for an old price.
    const current = new Date(existing.expires_at).getTime() > Date.now() && Number(existing.subtotal_paise) === half;
    if (existing.status === "approved" || current) return existing;
    await must(supabaseAdmin.from("engagement_payment_requests").update({ status: "cancelled" }).eq("id", existing.id).neq("status", "approved"));
  }
  const credit = stage === "initial-invoice" ? Math.min(await enquiryCredit(engagement), half - 100) : 0;
  try {
    return await createPaymentRequest({
      proposalId: engagement.proposal_id ?? null,
      clientId: engagement.client_id ?? null,
      engagementId: engagement.id,
      stageNumber: STEP[stage],
      milestoneTitle: `${stage === "initial-invoice" ? "Advance payment" : "Final payment"}: ${engagement.project_title ?? engagement.engagement_ref}`.slice(0, 200),
      subtotalPaise: half,
      discountPaise: Math.max(0, credit),
      gstRateBps: GST_RATE_BPS,
      expiresInDays: 14,
    });
  } catch (error) {
    // The database allows one open request for each half: somebody else has made it in the same moment.
    const theirs = await openRequest(engagement.id, stage);
    if (theirs) return theirs;
    throw error;
  }
}
