import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { sendQuotationEmail } from "@/lib/email/send-quotation-email";
import type { QuotationAuditLog, QuotationLineItem, QuotationLineItemInput, QuotationRecord, QuotationVersion } from "@/types/quotations";
import { CANONICAL_SERVICES_CATALOG } from "./catalog-seed-data";
import {
  QUOTATION_VALIDITY_DAYS,
  createQuotationDraft,
  getQuotationAuditLogs,
  getQuotationById,
  getQuotationLineItems,
  getQuotationVersions,
  logQuotationAudit,
  publishQuotation,
  validateCouponCode,
} from "./db";
import { calculateDiscount, calculateLineTotal, calculateSubtotal, validatePublishReadiness } from "./pricing";

/** What the "New quotation" screen sends. */
export interface CreateQuotationInput {
  clientId?: string | null;
  /** The project that this quotation is for. Publishing opens its step 2. */
  engagementId?: string | null;
  companyName: string;
  contactName: string;
  contactEmail: string;
  contactPhone?: string | null;
  billingAddress?: string | null;
  cityStatePin?: string | null;
  projectTitle: string;
  projectBrief?: string | null;
  timelineEstimate?: string | null;
  validityDays?: number;
  lines: Array<{
    serviceCode: string;
    title?: string;
    scopeSummary?: string;
    deliverables?: string[];
    unit?: string;
    quantity: number;
    unitPriceRupees?: number | null;
    isIncludedNoCharge?: boolean;
    chargeWaiverReason?: string | null;
    isSelected: boolean;
  }>;
  manualDiscountRupees?: number;
  appliedCouponCode?: string | null;
  internalNotes?: string | null;
  publishImmediately?: boolean;
}

export interface QuotationDetails {
  quotation: QuotationRecord;
  lines: QuotationLineItem[];
  versions: QuotationVersion[];
  auditLogs: QuotationAuditLog[];
  /** What the client asked to change, newest first. */
  changeRequests: Array<{ id: string; requester_name: string; requester_email: string; notes: string; created_at: string }>;
  acceptance: { id: string; signer_name: string; signer_email: string; signer_title: string; created_at: string } | null;
}

/** One quotation with its services, versions, history and the client's acceptance. */
export async function getQuotationDetails(id: string): Promise<QuotationDetails | null> {
  const quotation = await getQuotationById(id);
  if (!quotation) return null;
  const [lines, versions, auditLogs, acceptance, requests] = await Promise.all([
    getQuotationLineItems(id),
    getQuotationVersions(id),
    getQuotationAuditLogs(id),
    supabaseAdmin.from("quotation_acceptances").select("id, signer_name, signer_email, signer_title, created_at").eq("quotation_id", id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    supabaseAdmin.from("quotation_revision_requests").select("id, requester_name, requester_email, notes, created_at").eq("quotation_id", id).order("created_at", { ascending: false }).limit(20),
  ]);
  if (requests.error) console.error("[quotations] change requests not read:", requests.error.message);
  if (acceptance.error) console.error("[quotations] acceptance not read:", acceptance.error.message);
  return { quotation, lines, versions, auditLogs, changeRequests: requests.data ?? [], acceptance: acceptance.data };
}

/** The lines of the screen as quotation lines: catalogue texts where none were typed, money in paise. */
export function quotationLinesFromInput(lines: CreateQuotationInput["lines"]): Array<QuotationLineItem & QuotationLineItemInput> {
  return lines.map((l, idx) => {
    const service = CANONICAL_SERVICES_CATALOG.find((c) => c.service_code === l.serviceCode);
    const unitPaise = l.unitPriceRupees === undefined || l.unitPriceRupees === null ? null : Math.round(l.unitPriceRupees * 100);
    const quantity = Math.max(1, Math.round(l.quantity || 1));
    const noCharge = l.isIncludedNoCharge === true;
    return {
      service_code: l.serviceCode,
      category_code: service?.category_code ?? "A",
      category_name: service?.category_name ?? "Services",
      title: l.title || service?.title || l.serviceCode,
      scope_summary: l.scopeSummary || service?.scope_description || "",
      deliverables: l.deliverables ?? [...(service?.deliverables ?? [])],
      unit: l.unit || service?.unit || "project",
      quantity,
      quoted_unit_price_paise: unitPaise,
      extended_amount_paise: calculateLineTotal(unitPaise, quantity, noCharge),
      included_at_no_additional_charge: noCharge,
      inclusion_rationale: l.chargeWaiverReason || null,
      is_selected: l.isSelected,
      sort_order: (idx + 1) * 10,
    };
  });
}

/** Save a new quotation. With publishImmediately the client gets it by email. */
export async function createQuotation(input: CreateQuotationInput, actor: { userId: string }): Promise<{ ok: true; quotation: QuotationRecord } | { ok: false; error: string }> {
  try {
    const lines = quotationLinesFromInput(input.lines ?? []);
    if (input.publishImmediately) {
      const ready = validatePublishReadiness(lines, { project_title: input.projectTitle, recipient_email: input.contactEmail, company_name: input.companyName, recipient_name: input.contactName });
      if (!ready.isValid) return { ok: false, error: `The quotation is not ready: ${ready.errors.join(" ")}` };
    }

    const subtotal = calculateSubtotal(lines);
    const manualPaise = Math.max(0, Math.round((input.manualDiscountRupees || 0) * 100));
    const code = input.appliedCouponCode?.trim();
    const check = code ? await validateCouponCode(code, subtotal, input.clientId ?? undefined) : null;
    if (check && !check.isValid) return { ok: false, error: check.error || "This coupon cannot be used." };
    const { discountPaise } = calculateDiscount(subtotal, check?.coupon, manualPaise);
    // A coupon that does not stack is only used when it takes off more than the manual discount.
    const couponUsed = Boolean(check?.coupon) && (check!.coupon!.can_stack || check!.discountPaise >= manualPaise);

    const days = Math.min(365, Math.max(1, Math.round(input.validityDays || QUOTATION_VALIDITY_DAYS)));
    let quotation = await createQuotationDraft({
      client_id: input.clientId || null,
      engagement_id: input.engagementId || null,
      company_name: input.companyName,
      recipient_name: input.contactName || input.companyName,
      recipient_email: input.contactEmail,
      recipient_phone: input.contactPhone,
      billing_address: input.billingAddress,
      city_state_pin: input.cityStatePin,
      project_title: input.projectTitle,
      project_brief: input.projectBrief,
      timeline_estimate: input.timelineEstimate,
      internal_notes: input.internalNotes,
      valid_until: new Date(Date.now() + days * 86_400_000).toISOString(),
      created_by: actor.userId,
      discount_paise: discountPaise,
      discount_label: couponUsed ? check!.label : null,
      applied_coupon_code: couponUsed ? check!.coupon!.code : null,
      line_items: lines,
    });

    if (input.publishImmediately) {
      quotation = await publishQuotation(quotation.id, actor.userId);
      const sent = await sendQuotationEmail({ quotation, recipientEmail: quotation.recipient_email, selectedServicesCount: lines.filter((l) => l.is_selected).length }).catch((e) => {
        console.error("[quotations] email:", e instanceof Error ? e.message : e);
        return { success: false };
      });
      const state = sent.success ? "email_sent" : "email_failed";
      const { error } = await supabaseAdmin.from("quotations").update({ delivery_state: state }).eq("id", quotation.id);
      if (error) console.error("[quotations] delivery state:", error.message);
      await logQuotationAudit(quotation.id, state, actor.userId, quotation.recipient_email);
      quotation = { ...quotation, delivery_state: state };
    }
    return { ok: true, quotation };
  } catch (error) {
    console.error("[quotations] create:", error);
    return { ok: false, error: error instanceof Error ? error.message : "The quotation could not be saved. Please try again." };
  }
}
