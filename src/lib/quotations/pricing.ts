/**
 * Pure, deterministic pricing and calculation engine for V6 Quotations
 * 
 * Strict invariants:
 * - Integer paise (minor currency units) for all monetary math.
 * - Exactly two 50% payment milestones with sum conservation:
 *   milestone1Paise = Math.floor(totalPayablePaise / 2)
 *   milestone2Paise = totalPayablePaise - milestone1Paise
 *   milestone1Paise + milestone2Paise === totalPayablePaise
 * - Zero leaking of unselected or unpriced lines in public projections.
 * - Selected unpriced lines block publish readiness.
 */

import {
  QuotationLineItem,
  QuotationRecord,
  QuotationStatus,
  QuotationCoupon,
  PublicQuotationProjection,
  PublicQuotationLineItem,
  QuotationCalculationResult,
} from '@/types/quotations';
import type { MoneyResult } from '@/lib/pure/csc-split';

export const DEFAULT_LIT_ISSUER = {
  legal_name: 'LOGIC INTELLIGENCE TECHNOLOGIES',
  msme_udyam: 'UDYAM-TN-03-0345274',
  msme_category: 'Micro Enterprise · Services',
  registered_address: 'Eachanari, Coimbatore, Tamil Nadu 641021, India',
  official_email: 'hello@logicintelligencetechnologies.in',
  official_website: 'https://www.logicintelligencetechnologies.in',
  founder_signatory: 'Vikash Saravanan, Founder',
  gstin_notice: 'Not registered under GST. No GST is charged.',
} as const;

/** Shown while nobody has named a timeline. A timeline is never invented. */
export const TIMELINE_NOT_SET = 'To be agreed';

/** The terms on the client's page and in the PDF: one list, so that both always say the same. */
export const STANDARD_QUOTATION_TERMS: string[] = [
  'This quotation is valid until the date shown on it. After that date, we confirm the price and the scope again.',
  'Only the services listed in this quotation are included. Cloud subscriptions, domains and other third-party costs are separate.',
  'Accepting this quotation confirms the services, the deliverables and the price. It is not a payment and not a signed agreement.',
  'Work starts after both parties have signed the agreement and the first half has been paid.',
  'The price is paid in two halves: the first before the work starts, and the second after the delivery has been accepted and before the source code and the rights are handed over.',
  'Changes to the scope during the project are agreed in writing as a change request.',
  'The client provides the content, the brand files, the third-party accounts and the access that the work needs in good time.',
];

/**
 * Converts Indian Rupees to integer Paise.
 */
export function rupeesToPaise(rupees: number | null | undefined): number {
  if (typeof rupees !== 'number' || isNaN(rupees)) return 0;
  return Math.round(rupees * 100);
}

/**
 * Converts integer Paise to Indian Rupees.
 */
export function paiseToRupees(paise: number | null | undefined): number {
  if (typeof paise !== 'number' || isNaN(paise)) return 0;
  return paise / 100;
}

/**
 * Format integer paise into Indian Currency string (INR)
 * e.g. 5000000 -> "₹50,000.00"
 */
export function formatPaiseToINR(paise: number | null | undefined, includeDecimals = true): string {
  const safePaise = typeof paise === 'number' && !isNaN(paise) ? paise : 0;
  const rupees = safePaise / 100;
  return (
    '₹' +
    rupees.toLocaleString('en-IN', {
      minimumFractionDigits: includeDecimals ? 2 : 0,
      maximumFractionDigits: 2,
    })
  );
}

/**
 * Calculates extended line total in integer paise.
 * Returns 0 if included at no charge or if price is null/quantity <= 0.
 */
export function calculateLineTotalStrict(
  unitPricePaise: number | null,
  quantity: number,
  isIncludedNoCharge: boolean
): MoneyResult<number> {
  if (isIncludedNoCharge) return { ok: true, value: 0 };
  if (unitPricePaise === null || unitPricePaise === undefined) {
    return { ok: false, error: 'Missing unit price for chargeable line item' };
  }
  if (!Number.isFinite(unitPricePaise) || unitPricePaise < 0) {
    return { ok: false, error: 'Invalid unit price' };
  }
  if (!Number.isFinite(quantity) || quantity <= 0) {
    return { ok: false, error: 'Quantity must be positive' };
  }
  return { ok: true, value: Math.round(unitPricePaise * quantity) };
}

export function calculateLineTotal(
  unitPricePaise: number | null,
  quantity: number,
  isIncludedNoCharge: boolean
): number {
  const res = calculateLineTotalStrict(unitPricePaise, quantity, isIncludedNoCharge);
  return res.ok ? res.value : 0;
}

/**
 * Calculates subtotal for all selected lines in integer paise.
 */
export function calculateSubtotal(lines: ReadonlyArray<QuotationLineItem>): number {
  return lines.reduce((acc, line) => {
    if (!line.is_selected) return acc;
    return (
      acc +
      calculateLineTotal(
        line.quoted_unit_price_paise,
        line.quantity,
        line.included_at_no_additional_charge
      )
    );
  }, 0);
}

/** A client sees a quotation only after it was published. */
export function isClientVisible(status: QuotationStatus): boolean {
  return ['published', 'accepted', 'changes_requested', 'expired'].includes(status);
}

/** A coupon can only be used when it takes something off the price. */
export function couponHasDiscount(coupon: QuotationCoupon): boolean {
  return coupon.discount_type === 'percentage' ? Number(coupon.discount_percentage) > 0 : Number(coupon.discount_paise) > 0;
}

/** Why a coupon cannot be used for this quotation, in words for the client; null when it can. */
export function couponProblem(coupon: QuotationCoupon, subtotalPaise: number, clientId?: string, now = Date.now()): string | null {
  if (!coupon.is_active) return 'This coupon is not active.';
  if (!couponHasDiscount(coupon)) return 'This coupon has no discount.';
  if (coupon.starts_at && Date.parse(coupon.starts_at) > now) return 'This coupon cannot be used yet.';
  if (coupon.expires_at && Date.parse(coupon.expires_at) < now) return 'This coupon has expired.';
  if (coupon.max_redemptions && coupon.current_redemptions >= coupon.max_redemptions) return 'This coupon has been used up.';
  if (coupon.min_subtotal_paise && subtotalPaise < coupon.min_subtotal_paise) return `This coupon needs a subtotal of at least ${formatPaiseToINR(coupon.min_subtotal_paise)}.`;
  if (coupon.allowed_client_ids?.length && (!clientId || !coupon.allowed_client_ids.includes(clientId))) return 'This coupon is for another client.';
  return null;
}

/**
 * Calculates discount in integer paise from coupon and/or manual founder discount.
 * Enforces non-negative bounds and caps at subtotal.
 */
export function calculateDiscount(
  subtotalPaise: number,
  coupon?: QuotationCoupon | null,
  manualDiscountPaise: number = 0
): { discountPaise: number; label: string } {
  const subtotal = Math.max(0, Math.round(subtotalPaise || 0));
  const manual = Math.max(0, Math.round(manualDiscountPaise || 0));

  let couponDiscount = 0;
  let couponLabel = '';

  if (coupon && coupon.is_active) {
    const meetsMin = !coupon.min_subtotal_paise || subtotal >= coupon.min_subtotal_paise;
    if (meetsMin) {
      if (coupon.discount_type === 'percentage' && typeof coupon.discount_percentage === 'number') {
        const raw = Math.round(subtotal * (coupon.discount_percentage / 100));
        couponDiscount = coupon.max_discount_paise ? Math.min(raw, coupon.max_discount_paise) : raw;
        couponLabel = `${coupon.code} (${coupon.discount_percentage}%)`;
      } else if (coupon.discount_type === 'fixed_paise' && typeof coupon.discount_paise === 'number') {
        const raw = Math.round(coupon.discount_paise);
        couponDiscount = coupon.max_discount_paise ? Math.min(raw, coupon.max_discount_paise) : raw;
        couponLabel = `${coupon.code} (${formatPaiseToINR(couponDiscount)})`;
      }
    }
  }

  let totalDiscount = 0;
  const labelParts: string[] = [];

  if (couponDiscount > 0 && manual > 0) {
    if (coupon?.can_stack) {
      totalDiscount = manual + couponDiscount;
      labelParts.push(`Manual: ${formatPaiseToINR(manual)}`, couponLabel);
    } else {
      if (couponDiscount >= manual) {
        totalDiscount = couponDiscount;
        labelParts.push(couponLabel);
      } else {
        totalDiscount = manual;
        labelParts.push(`Manual Discount (${formatPaiseToINR(manual)})`);
      }
    }
  } else if (couponDiscount > 0) {
    totalDiscount = couponDiscount;
    labelParts.push(couponLabel);
  } else if (manual > 0) {
    totalDiscount = manual;
    labelParts.push(`Manual Discount (${formatPaiseToINR(manual)})`);
  }

  // Non-negative bound and capped at subtotal
  const discountPaise = Math.min(subtotal, Math.max(0, totalDiscount));
  const label = labelParts.join(' + ') || 'No Discount';

  return { discountPaise, label };
}

/**
 * Pure calculation for dual 50/50 payment milestones.
 * Invariant: milestone1Paise + milestone2Paise === totalPayablePaise
 */
export function calculateMilestones(totalPayablePaise: number): {
  milestone1Paise: number;
  milestone2Paise: number;
  roundingAdjustmentPaise: number;
} {
  const total = Math.max(0, Math.round(totalPayablePaise || 0));
  const milestone1Paise = Math.floor(total / 2);
  const milestone2Paise = total - milestone1Paise;
  const roundingAdjustmentPaise = milestone2Paise - milestone1Paise;

  if (milestone1Paise + milestone2Paise !== total) {
    throw new Error(
      `Milestone allocation invariant failed: ${milestone1Paise} + ${milestone2Paise} !== ${total}`
    );
  }

  return { milestone1Paise, milestone2Paise, roundingAdjustmentPaise };
}

/**
 * Validates whether a quotation is ready for founder review or publishing.
 * Invariants:
 * - At least 1 selected line.
 * - Every selected line MUST have (quoted_unit_price_paise !== null && quoted_unit_price_paise > 0) OR included_at_no_additional_charge === true.
 * - Any selected unpriced line blocks publication with exact error:
 *   "Line [title] is selected but unpriced. Enter an approved price or remove."
 */
export function validatePublishReadiness(
  lines: QuotationLineItem[],
  quotation?: Partial<QuotationRecord>
): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];

  const selectedLines = lines.filter((l) => l.is_selected);
  if (selectedLines.length === 0) {
    errors.push('At least one service line must be selected.');
  }

  for (const line of selectedLines) {
    const isPriced =
      line.quoted_unit_price_paise !== null &&
      line.quoted_unit_price_paise !== undefined &&
      line.quoted_unit_price_paise > 0;
    const isIncluded = line.included_at_no_additional_charge === true;

    if (!isPriced && !isIncluded) {
      const lineName = line.title || line.service_code || 'Service';
      errors.push(`Line [${lineName}] is selected but unpriced. Enter an approved price or remove.`);
    }

    if (line.quantity <= 0) {
      const lineName = line.title || line.service_code || 'Service';
      errors.push(`Line [${lineName}] has an invalid quantity: ${line.quantity}. Must be greater than 0.`);
    }
  }

  if (quotation) {
    if (quotation.project_title !== undefined && !quotation.project_title?.trim()) {
      errors.push('Project title is required.');
    }
    if (quotation.recipient_email !== undefined && !quotation.recipient_email?.trim()) {
      errors.push('Recipient email is required.');
    }
    if (
      quotation.company_name !== undefined &&
      !quotation.company_name?.trim() &&
      !quotation.recipient_name?.trim()
    ) {
      errors.push('Recipient name or company name is required.');
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Comprehensive quotation calculation helper
 */
export function calculateQuotation(
  lines: QuotationLineItem[],
  coupon?: QuotationCoupon | null,
  manualDiscountPaise: number = 0,
  taxPaise: number = 0,
  quotation?: Partial<QuotationRecord>
): QuotationCalculationResult {
  const subtotalPaise = calculateSubtotal(lines);
  const { discountPaise } = calculateDiscount(subtotalPaise, coupon, manualDiscountPaise);
  const tax = Math.max(0, Math.round(taxPaise || 0));
  const totalPayablePaise = Math.max(0, subtotalPaise - discountPaise + tax);
  const { milestone1Paise, milestone2Paise, roundingAdjustmentPaise } =
    calculateMilestones(totalPayablePaise);

  const { isValid, errors } = validatePublishReadiness(lines, quotation);

  return {
    subtotalPaise,
    discountPaise,
    taxPaise: tax,
    totalPayablePaise,
    milestone1Paise,
    milestone2Paise,
    roundingAdjustmentPaise,
    isValidForPublish: isValid,
    validationErrors: errors,
  };
}

/**
 * Produces a client-safe projection of a quotation.
 * CRITICAL INVARIANT: Filters out all lines where !line.is_selected or
 * (line.quoted_unit_price_paise === null && !line.included_at_no_additional_charge).
 * Never leaks unselected or unpriced rows into client projection.
 * Excludes internal notes.
 */
export function projectPublicQuotation(
  quote: QuotationRecord,
  lines: QuotationLineItem[],
  issuerDetails?: Partial<PublicQuotationProjection['issuer']>
): PublicQuotationProjection {
  const eligibleLines = lines.filter(
    (line) =>
      line.is_selected &&
      ((line.quoted_unit_price_paise !== null &&
        line.quoted_unit_price_paise !== undefined &&
        line.quoted_unit_price_paise > 0) ||
        line.included_at_no_additional_charge === true)
  );

  const subtotalPaise = eligibleLines.reduce((acc, line) => {
    return (
      acc +
      calculateLineTotal(
        line.quoted_unit_price_paise,
        line.quantity,
        line.included_at_no_additional_charge
      )
    );
  }, 0);

  const discountPaise = Math.min(subtotalPaise, Math.max(0, quote.discount_paise || 0));
  const taxPaise = Math.max(0, quote.tax_paise || 0);
  const totalPayablePaise = Math.max(0, subtotalPaise - discountPaise + taxPaise);
  const { milestone1Paise, milestone2Paise } = calculateMilestones(totalPayablePaise);

  const items: PublicQuotationLineItem[] = eligibleLines.map((line, idx) => {
    const unitPrice = line.included_at_no_additional_charge
      ? 0
      : (line.quoted_unit_price_paise ?? 0);
    const extended = calculateLineTotal(
      line.quoted_unit_price_paise,
      line.quantity,
      line.included_at_no_additional_charge
    );

    return {
      item_number: idx + 1,
      service_code: line.service_code,
      category_name: line.category_name || 'General Services',
      title: line.title,
      scope_summary: line.scope_summary,
      deliverables: line.deliverables ? [...line.deliverables] : undefined,
      unit: line.unit || 'project',
      quantity: line.quantity,
      quoted_unit_price_paise: unitPrice,
      extended_amount_paise: extended,
      included_at_no_additional_charge: line.included_at_no_additional_charge,
      inclusion_rationale: line.inclusion_rationale || undefined,
    };
  });

  const issuer = {
    ...DEFAULT_LIT_ISSUER,
    ...issuerDetails,
  };

  return {
    quotation_ref: quote.quotation_ref,
    version_number: quote.version_number,
    project_title: quote.project_title,
    project_brief: quote.project_brief || undefined,
    timeline_estimate: quote.timeline_estimate || undefined,
    currency: quote.currency || 'INR',
    date_issued: quote.issued_at || new Date().toISOString().split('T')[0],
    valid_until: quote.valid_until || '',
    status: quote.status,
    issuer,
    client: {
      company_name: quote.company_name,
      contact_name: quote.recipient_name,
      contact_email: quote.recipient_email,
      contact_phone: quote.recipient_phone || undefined,
      billing_address: quote.billing_address || undefined,
      city_state_pin: quote.city_state_pin || undefined,
    },
    items,
    subtotal_paise: subtotalPaise,
    discount_paise: discountPaise,
    discount_label: quote.discount_label || (discountPaise > 0 ? 'Applied Discount' : undefined),
    tax_paise: taxPaise,
    tax_label: quote.tax_label || undefined,
    total_payable_paise: totalPayablePaise,
    milestone_1_paise: milestone1Paise,
    milestone_2_paise: milestone2Paise,
    milestone_1_description:
      'Initial Project Commitment (50%) — Due upon contract/SOW execution, before work commences',
    milestone_2_description:
      'Final Project Settlement (50%) — Due upon delivery acceptance, before source code/IP handover',
    terms: quote.terms && quote.terms.length > 0 ? [...quote.terms] : [...STANDARD_QUOTATION_TERMS],
    version_hash: quote.latest_version_id || undefined,
  };
}
