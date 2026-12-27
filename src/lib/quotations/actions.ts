'use server';

import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { requireCapabilityAction } from '@/lib/auth/session';
import { notifyFounder } from '@/lib/omnichannel/founder';
import { supabaseAdmin } from '@/lib/supabase/admin';
import {
  acceptQuotation,
  createCoupon,
  getQuotationByToken,
  getQuotationLineItems,
  logQuotationAudit,
  submitQuotationRevisionRequest,
  toggleCouponStatus,
  validateCouponCode,
} from '@/lib/quotations/db';
import { calculateQuotation, formatPaiseToINR } from '@/lib/quotations/pricing';
import type { CreateCouponInput, QuotationCoupon } from '@/types/quotations';

export interface ActionResult<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// ── 6. Apply Coupon Action (Client or Admin) ─────────────────────────────────

export async function applyCouponAction(
  token: string,
  couponCode: string
): Promise<ActionResult<any>> {
  try {
    const cleanToken = (token || '').trim();
    const cleanCode = (couponCode || '').trim();

    if (!cleanToken) {
      return { success: false, error: 'Quotation access token is required.' };
    }
    if (!cleanCode) {
      return { success: false, error: 'Please enter a coupon code.' };
    }

    const quotation = await getQuotationByToken(cleanToken);
    if (!quotation) {
      return { success: false, error: 'Quotation not found for the provided access token.' };
    }

    if (!['draft', 'published', 'changes_requested'].includes(quotation.status)) {
      return {
        success: false,
        error: `Coupons cannot be applied to a quotation in "${quotation.status}" status.`,
      };
    }

    const validation = await validateCouponCode(
      cleanCode,
      quotation.subtotal_paise,
      quotation.client_id || undefined
    );

    if (!validation.isValid || !validation.coupon) {
      return {
        success: false,
        error: validation.error || 'Invalid or expired coupon code.',
      };
    }

    if (quotation.discount_paise > 0) {
      return { success: false, error: 'This quotation already has a discount.' };
    }

    const lines = (await getQuotationLineItems(quotation.id)).filter((l) => l.is_selected);
    const updatedCalc = calculateQuotation(lines, validation.coupon, 0, quotation.tax_paise, quotation);

    // Saved before it is shown: the client accepts and pays the total on the screen.
    const { data: saved, error: saveError } = await supabaseAdmin
      .from('quotations')
      .update({
        applied_coupon_code: validation.coupon.code,
        discount_paise: updatedCalc.discountPaise,
        discount_label: validation.label,
        total_payable_paise: updatedCalc.totalPayablePaise,
        milestone1_paise: updatedCalc.milestone1Paise,
        milestone2_paise: updatedCalc.milestone2Paise,
        updated_at: new Date().toISOString(),
      })
      .eq('id', quotation.id)
      .eq('discount_paise', 0)
      .in('status', ['draft', 'published', 'changes_requested'])
      .select('id');
    if (saveError || !saved?.length) {
      return { success: false, error: 'The coupon could not be saved. Please try again.' };
    }
    await logQuotationAudit(quotation.id, 'coupon_applied', undefined, quotation.recipient_email, {
      code: validation.coupon.code,
      discount_paise: updatedCalc.discountPaise,
      total_payable_paise: updatedCalc.totalPayablePaise,
    });
    revalidatePath(`/admin/quotations/${quotation.id}`);

    return {
      success: true,
      data: {
        discountLabel: validation.label,
        calculation: updatedCalc,
      },
      message: `Coupon "${validation.coupon.code}" applied successfully.`,
    };
  } catch (err: any) {
    console.error('[applyCouponAction] error:', err);
    return { success: false, error: err.message || 'Failed to apply coupon' };
  }
}

// ── 7. Client Formal Acceptance Action ───────────────────────────────────────

export async function acceptQuotationClientAction(
  token: string,
  clientDetails: {
    clientName: string;
    clientEmail: string;
    clientDesignation?: string;
    clientCompany?: string;
    consentCheckboxes: {
      exact_version: boolean;
      scope_and_pricing: boolean;
      two_milestones: boolean;
      authority_declaration: boolean;
    };
    /** The total on the client's screen. */
    totalPaise: number;
  }
): Promise<ActionResult<any>> {
  try {
    const cleanToken = (token || '').trim();
    if (!cleanToken) {
      return { success: false, error: 'Quotation access token is required.' };
    }

    if (!clientDetails.clientName?.trim()) {
      return { success: false, error: 'Please enter your full name.' };
    }
    if (!clientDetails.clientEmail?.trim()) {
      return { success: false, error: 'Please enter your business email address.' };
    }

    const consent = clientDetails.consentCheckboxes;
    if (!consent?.exact_version || !consent.scope_and_pricing || !consent.two_milestones || !consent.authority_declaration) {
      return { success: false, error: 'Please confirm all four points before you accept.' };
    }

    const quotation = await getQuotationByToken(cleanToken);
    if (!quotation) {
      return { success: false, error: 'Quotation not found for the provided access token.' };
    }

    const h = await headers();
    const result = await acceptQuotation({
      quotationId: quotation.id,
      secureToken: cleanToken,
      clientName: clientDetails.clientName.trim(),
      clientEmail: clientDetails.clientEmail.trim().toLowerCase(),
      clientDesignation: clientDetails.clientDesignation?.trim(),
      clientCompany: clientDetails.clientCompany?.trim() || quotation.company_name,
      expectedTotalPaise: Math.round(clientDetails.totalPaise),
      ipAddress: (h.get('x-forwarded-for') || h.get('x-real-ip') || '').split(',')[0].trim() || null,
      userAgent: h.get('user-agent')?.slice(0, 300) || null,
    });

    if (!result.success) {
      return { success: false, error: result.error || 'Your acceptance could not be saved. Please try again.' };
    }
    if (!result.alreadyAccepted) {
      await notifyFounder(
        { kind: 'quotation', event: 'accepted', reference: quotation.quotation_ref, customer: `${clientDetails.clientName.trim()}, ${quotation.company_name}`, total: formatPaiseToINR(quotation.total_payable_paise) },
        `quotation-accepted:${quotation.id}`,
      );
    }
    // The project opens in the same step, also on a second call after a failed one. It never throws.
    const { openProjectForQuotation } = await import('@/lib/engagements/from-quotation');
    const project = await openProjectForQuotation(quotation.id);
    // The chat gets its link to the agreement only now, when the quotation points to its project.
    if (project.ok ? project.welcomed || (project.leftAlone && !result.alreadyAccepted) : !result.alreadyAccepted) {
      const { projectNews } = await import('@/lib/orders/service');
      await projectNews({ quotationId: quotation.id }, 'accepted');
    }

    revalidatePath(`/quotation/${cleanToken}`);
    revalidatePath('/admin/quotations');
    revalidatePath(`/admin/quotations/${quotation.id}`);

    return {
      success: true,
      data: result,
      message: 'Quotation accepted.',
    };
  } catch (err: any) {
    console.error('[acceptQuotationClientAction] error:', err);
    return { success: false, error: err.message || 'Failed to accept quotation' };
  }
}

// ── 8. Client Revision Request Action ────────────────────────────────────────

export async function requestQuotationRevisionClientAction(
  token: string,
  details: { name: string; email: string; notes: string }
): Promise<ActionResult<any>> {
  try {
    const cleanToken = (token || '').trim();
    if (!cleanToken) {
      return { success: false, error: 'Quotation access token is required.' };
    }
    if (!details.notes?.trim()) {
      return { success: false, error: 'Please write what should change.' };
    }

    const quotation = await getQuotationByToken(cleanToken);
    if (!quotation) {
      return { success: false, error: 'Quotation not found.' };
    }

    const result = await submitQuotationRevisionRequest(quotation.id, {
      name: details.name || quotation.recipient_name,
      email: details.email || quotation.recipient_email,
      notes: details.notes.trim(),
    });

    if (!result.success) {
      return { success: false, error: result.error || 'Your notes could not be saved. Please try again.' };
    }
    await notifyFounder(
      { kind: 'quotation', event: 'changes', reference: quotation.quotation_ref, customer: `${details.name || quotation.recipient_name}, ${quotation.company_name}`, total: formatPaiseToINR(quotation.total_payable_paise), notes: details.notes.trim() },
      `quotation-changes:${result.requestId ?? quotation.id}`,
    );

    revalidatePath(`/quotation/${cleanToken}`);
    revalidatePath('/admin/quotations');
    revalidatePath(`/admin/quotations/${quotation.id}`);

    return {
      success: true,
      data: result,
      message: 'Your notes were sent.',
    };
  } catch (err: any) {
    console.error('[requestQuotationRevisionClientAction] error:', err);
    return { success: false, error: err.message || 'Failed to submit revision request' };
  }
}

// ── Coupons (founder only) ──────────────────────────────────────────────────

export async function createCouponAction(
  input: CreateCouponInput
): Promise<ActionResult<QuotationCoupon>> {
  try {
    const session = await requireCapabilityAction('coupon.manage', 'coupon.create');

    const created = await createCoupon({
      ...input,
      created_by: session.userId,
      approved_by: session.userId,
    });

    revalidatePath('/admin/quotations/coupons');
    return {
      success: true,
      data: created,
      message: `Coupon "${created.code}" created successfully.`,
    };
  } catch (err: any) {
    console.error('[createCouponAction] error:', err);
    return { success: false, error: err.message || 'Failed to create coupon' };
  }
}

export async function toggleCouponStatusAction(
  id: string,
  isActive: boolean
): Promise<ActionResult<QuotationCoupon>> {
  try {
    await requireCapabilityAction('coupon.activate', 'coupon.toggle');

    const updated = await toggleCouponStatus(id, isActive);

    revalidatePath('/admin/quotations/coupons');
    return {
      success: true,
      data: updated,
      message: `Coupon "${updated.code}" is now ${isActive ? 'active' : 'inactive'}.`,
    };
  } catch (err: any) {
    console.error('[toggleCouponStatusAction] error:', err);
    return { success: false, error: err.message || 'Failed to update coupon status' };
  }
}
