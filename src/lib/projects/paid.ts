/** A half of the price has arrived: online by itself, or a bank transfer that the founder records in Admin. */
import 'server-only';
import { GST_RATE_BPS, INVOICE_TITLE } from '@/config/tax';
import { formatPaise } from '@/config/catalog';
import { DOCUMENTS_BUCKET } from '@/lib/documents/storage';
import type { AttachmentRef, EmailAttachment } from '@/lib/email/send-email';
import type { ClientEngagement, EngagementStage } from '@/lib/engagements/types';
import { recordFailure } from '@/lib/ops/failure';
import { ensureStagePaymentRequest, type PaymentStage } from '@/lib/payments/stage-requests';
import { generatePaymentReceiptPdf, generateTaxInvoicePdf } from '@/lib/pdf/invoice-receipt-generator';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { must } from '@/lib/supabase/read';
import type { EngagementPaymentRequest } from '@/types/payments';
import { loadProject, move, openNext } from './engine';
import { tellChat, tellClient } from './news';

export interface PaidInput {
  engagementRef: string;
  stageKey: PaymentStage;
  actorName?: string;
  reconciliationNotes?: string;
  /** Integer paise. Left out: exactly the amount that is due. */
  receivedPaise?: number;
  transactionRef?: string;
  /** Set for an online payment, whose invoice and receipt are issued and emailed already. */
  issuedDocuments?: { invoiceNumber: string; receiptNumber: string };
}
export type PaidResult = { success: true; stages: EngagementStage[]; message: string; /** This call has recorded it. */ recorded: boolean } | { success: false; error: string };

export async function reconcileEngagementStagePayment(input: PaidInput): Promise<PaidResult> {
  const { stageKey, issuedDocuments } = input, first = stageKey === 'initial-invoice';
  if (stageKey !== 'initial-invoice' && stageKey !== 'final-payment') return { success: false, error: 'Only the advance payment and the final payment can be recorded.' };
  try {
    const p = await loadProject(input.engagementRef);
    if (!p) return { success: false, error: `Project ${input.engagementRef} not found.` };
    const stages = async () => Object.values((await loadProject(p.row.id))!.steps).sort((a, b) => a.ordinal - b.ordinal);
    if (['verified', 'paid', 'approved', 'completed'].includes(p.steps[stageKey].status)) {
      await openNext(p.row.id, stageKey);
      return { success: true, recorded: false, stages: await stages(), message: 'This payment was already recorded.' };
    }
    if (p.steps[stageKey].status === 'locked') return { success: false, error: first ? 'The agreement is not signed and confirmed yet.' : 'The client has not accepted the result yet.' };
    const request = await ensureStagePaymentRequest(p.row, stageKey);
    if (!request) return { success: false, error: 'This project has no agreed price yet.' };
    const due = Number(request.total_payable_paise), received = input.receivedPaise ?? due;
    if (received !== due) return { success: false, error: `The amount received must be ${formatPaise(due)}.` };

    const at = new Date().toISOString(), paid = { paidAt: at, paise: due, by: input.actorName ?? 'Super Admin', reference: input.transactionRef ?? '', note: input.reconciliationNotes ?? '' };
    const recorded = await move(p, { key: stageKey, from: ['available', 'in_progress', 'under_review', 'changes_requested'], to: 'verified', snapshot: { paid }, by: paid.by, action: 'payment_received' });
    await openNext(p.row.id, stageKey);
    if (!recorded) return { success: true, recorded, stages: await stages(), message: 'This payment was already recorded.' };

    // A bank transfer closes the page with the online payment, so that nobody pays twice.
    if (!issuedDocuments) await must(supabaseAdmin.from('engagement_payment_requests').update({ status: 'approved', updated_at: at }).eq('id', request.id));
    await must(supabaseAdmin.from('engagement_payment_requests').update({ status: 'cancelled', updated_at: at }).eq('engagement_id', p.row.id).eq('stage_number', request.stage_number).in('status', ['awaiting_billing_details', 'ready_to_pay']));
    const files = issuedDocuments ? await linkIssued(p.row, stageKey, issuedDocuments) : await issue(p.row, stageKey, request, paid.reference || 'Bank transfer');
    const next = first ? 'onboarding' : 'handover', words = first ? 'Your project has started. The next step is the onboarding: your contact person, your texts and pictures, and the access.' : 'Everything is paid. The handover is open: it shows what belongs to you now.';
    // The invoice of an online payment comes in its own email, so here the workspace notice is enough.
    await tellClient(p.row, { step: next, title: 'Payment received', text: `Thank you, we have received ${formatPaise(due)}. ${words}`, category: 'payment', key: `paid:${stageKey}`, email: !issuedDocuments, attachments: files.attachments, attachmentRefs: files.refs });
    await tellChat(p.row, 'paid', next, '', due);
    return { success: true, recorded, stages: await stages(), message: `The payment is recorded. The step ${first ? 'Onboarding' : 'Handover and support'} is open.` };
  } catch (error) {
    await recordFailure('payment of a project', error);
    return { success: false, error: error instanceof Error ? error.message : 'The payment could not be recorded.' };
  }
}

interface Files { attachments?: EmailAttachment[]; refs?: AttachmentRef[] }
const label = (stage: PaymentStage) => (stage === 'initial-invoice' ? 'Advance payment' : 'Final payment');
const numbersOf = (ref: string, stage: PaymentStage) => { const n = `${ref.replace(/[^A-Z0-9]/gi, '')}-${stage === 'initial-invoice' ? '01' : '02'}`; return { invoice: `LIT-INV-${n}`, receipt: `LIT-REC-${n}` }; };
const linkRow = (row: ClientEngagement, stage: PaymentStage, kind: 'invoice' | 'receipt', number: string, file?: { bytes: Uint8Array; sha256: string }) => ({
  engagement_id: row.id, stage_key: stage, document_title: `${label(stage)}: ${kind === 'invoice' ? INVOICE_TITLE : 'Receipt'}`, master_id: number, version_label: 'Issued', file_url: `/api/documents/${kind}/${number}/pdf`,
  ...(file ? { file_size_bytes: file.bytes.byteLength, sha256_hash: file.sha256 } : {}), is_client_visible: true, requires_signature: false, signature_status: 'none',
});
async function linkIssued(row: ClientEngagement, stage: PaymentStage, d: { invoiceNumber: string; receiptNumber: string }): Promise<Files> {
  const { error } = await supabaseAdmin.from('engagement_document_links').insert([linkRow(row, stage, 'invoice', d.invoiceNumber), linkRow(row, stage, 'receipt', d.receiptNumber)]);
  if (error) await recordFailure('documents of a payment', error);
  return {};
}

/** Invoice and receipt for a bank transfer. The payment stands also when a paper cannot be made: then the founder is told. */
async function issue(row: ClientEngagement, stage: PaymentStage, r: EngagementPaymentRequest, reference: string): Promise<Files> {
  try {
    const number = numbersOf(row.engagement_ref, stage), rupees = (paise: number) => Number(paise) / 100, tax = Number(r.cgst_paise) + Number(r.sgst_paise) + Number(r.igst_paise), base = Number(r.subtotal_paise), credit = Number(r.discount_paise);
    const date = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' }), meta = (row.metadata ?? {}) as { billing_address?: string; gstin?: string };
    const line = (description: string, paise: number) => ({ description, quantity: 1, unitPrice: rupees(paise), taxRatePercent: GST_RATE_BPS / 100, amount: rupees(paise) });
    const shared = {
      milestoneRef: label(stage),
      client: { legalName: row.company_name, attentionName: row.contact_name, billingAddress: meta.billing_address || 'Address not provided', email: row.contact_email, phone: row.contact_phone || undefined, gstin: meta.gstin || undefined },
      items: [line(`${label(stage)} (one half): ${row.project_title}`, base), ...(credit > 0 ? [line('Your paid enquiry, taken off', -credit)] : [])],
      subtotal: rupees(base - credit), cgstAmount: rupees(r.cgst_paise), sgstAmount: rupees(r.sgst_paise), igstAmount: rupees(r.igst_paise), totalTaxAmount: rupees(tax), taxRatePercent: GST_RATE_BPS / 100, notes: `Bank transfer. Reference: ${reference}`,
    };
    const total = rupees(r.total_payable_paise);
    const [invoice, receipt] = await Promise.all([
      generateTaxInvoicePdf({ ...shared, invoiceNumber: number.invoice, dateIssued: date, dueDate: date, totalPayable: total, status: 'paid', amountPaid: total, amountDue: 0 }),
      generatePaymentReceiptPdf({ ...shared, receiptNumber: number.receipt, invoiceNumber: number.invoice, datePaid: date, totalAmount: total, amountPaid: total, remainingBalance: 0, paymentHistory: [{ paymentMethod: 'Bank transfer', paymentDate: date, utrReference: reference, receivingBankRef: 'Confirmed by LIT', amountPaid: total, receiptNumber: number.receipt }] }),
    ]);
    const out: Required<Files> = { attachments: [], refs: [] };
    for (const [kind, file] of [['invoice', invoice], ['receipt', receipt]] as const) {
      const path = `financial/${kind}s/${number[kind]}.pdf`, content = Buffer.from(file.bytes);
      out.attachments.push({ filename: `${number[kind]}.pdf`, content, contentType: 'application/pdf' });
      const { error } = await supabaseAdmin.storage.from(DOCUMENTS_BUCKET).upload(path, content, { contentType: 'application/pdf', upsert: true });
      if (error) throw new Error(error.message);
      out.refs.push({ storageBucket: DOCUMENTS_BUCKET, storagePath: path, expectedSha256: file.sha256, filename: `${number[kind]}.pdf` });
      const doc = (await must(supabaseAdmin.from('financial_documents').upsert({ payment_request_id: r.id, doc_type: kind, document_number: number[kind], title: `${label(stage)}: ${kind === 'invoice' ? INVOICE_TITLE : 'Receipt'}`, storage_path: path, sha256_hash: file.sha256, byte_size: file.bytes.byteLength, client_id: row.client_id, status: 'issued', issued_at: new Date().toISOString() }, { onConflict: 'document_number' }).select('id').single())) as { id: string };
      await must(supabaseAdmin.from('engagement_payment_requests').update(kind === 'invoice' ? { invoice_id: doc.id } : { receipt_id: doc.id }).eq('id', r.id));
      await must(supabaseAdmin.from('engagement_document_links').insert(linkRow(row, stage, kind, number[kind], file)));
    }
    return out;
  } catch (error) {
    await recordFailure('invoice of a bank transfer', error);
    return {};
  }
}
