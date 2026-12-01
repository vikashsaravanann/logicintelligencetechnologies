import "server-only";
import React from "react";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { DOCUMENTS_BUCKET } from "@/lib/documents/storage";
import {
  generateTaxInvoicePdf,
  generatePaymentReceiptPdf,
  formatINR,
  type TaxInvoiceData,
  type PaymentReceiptData,
} from "@/lib/pdf/invoice-receipt-generator";
import { sendEmail } from "@/lib/email/send-email";
import PaymentVerifiedDualDocumentEmail from "@/emails/payment-verified-dual-document-email";
import { WATCHER_UPI_CONFIG } from "./watcher-config";

/**
 * Resolves the authoritative system super_admin user id for automated RPC calls.
 */
export async function resolveSystemSuperAdminId(): Promise<string | null> {
  const { data } = await supabaseAdmin
    .from("profiles")
    .select("id")
    .eq("role", "super_admin")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  return data?.id ?? null;
}

/**
 * Settles an approved standalone `engagement_payment_request` and issues dual Pure B&W PDFs + email.
 */
export async function settlePaymentRequestFromEvidence(params: {
  paymentRequestId: string;
  paymentAttemptId: string;
  utr: string;
  verifiedAmountPaise: number;
  adminUserId: string;
  notes?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const { paymentRequestId, paymentAttemptId, utr, verifiedAmountPaise, adminUserId, notes } = params;

  const { data: rpcResult, error: rpcError } = await supabaseAdmin.rpc(
    "reconcile_and_approve_payment",
    {
      p_payment_request_id: paymentRequestId,
      p_payment_attempt_id: paymentAttemptId,
      p_admin_user_id: adminUserId,
      p_bank_credit_reference: utr,
      p_bank_credit_amount_paise: verifiedAmountPaise,
      p_receiving_bank: WATCHER_UPI_CONFIG.RECEIVING_BANK_LABEL,
      p_reconciliation_notes: notes || `24/7 Axis Bank DKIM IMAP Watcher matched UTR ${utr}`,
    }
  );

  if (rpcError || (rpcResult && rpcResult.success === false)) {
    return {
      ok: false,
      error: rpcError?.message || rpcResult?.error || "reconcile_and_approve_payment failed",
    };
  }

  try {
    const { data: req } = await supabaseAdmin
      .from("engagement_payment_requests")
      .select("*, clients(*)")
      .eq("id", paymentRequestId)
      .single();

    if (!req) return { ok: true };

    const { data: billing } = await supabaseAdmin
      .from("payment_billing_submissions")
      .select("*")
      .eq("payment_request_id", paymentRequestId)
      .maybeSingle();

    const now = new Date();
    const currentYear = now.getFullYear();
    const hexSuffix = paymentRequestId.replace(/-/g, "").slice(0, 6).toUpperCase();
    const invoiceNumber = `LIT-INV-${currentYear}-${hexSuffix}`;
    const receiptNumber = `LIT-REC-${currentYear}-${hexSuffix}`;
    const formattedDate = now.toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });

    const clientName = billing?.legal_name || req.clients?.legal_name || req.clients?.display_name || "Enterprise Client";
    const clientCompany = billing?.company_name || "";
    const clientEmail = billing?.email || req.clients?.contact_email || "";
    const clientPhone = billing?.phone || "";
    const clientGstin = billing?.client_gstin || undefined;
    const billingAddress = [
      billing?.address_line1 || "",
      billing?.address_line2 || "",
      `${billing?.city || ""}, ${billing?.state || ""} ${billing?.postal_code || ""}`.trim(),
    ].filter(Boolean);

    const subtotalINR = Number(req.subtotal_paise || req.total_payable_paise) / 100;
    const verifiedINR = verifiedAmountPaise / 100;
    const cgstINR = Number(req.cgst_paise || 0) / 100;
    const sgstINR = Number(req.sgst_paise || 0) / 100;
    const igstINR = Number(req.igst_paise || 0) / 100;
    const taxRate = Number(req.gst_rate_bps || 1800) / 100;

    const invoiceData: TaxInvoiceData = {
      invoiceNumber,
      dateIssued: formattedDate,
      dueDate: formattedDate,
      placeOfSupply: billing?.place_of_supply || "Tamil Nadu (Code 33)",
      milestoneRef: req.milestone_title,
      client: {
        legalName: clientName,
        attentionName: clientCompany ? `${clientName} (${clientCompany})` : clientName,
        billingAddress: billingAddress.length > 0 ? billingAddress : ["Registered Corporate Address"],
        email: clientEmail,
        phone: clientPhone || undefined,
        gstin: clientGstin,
      },
      items: [
        {
          description: req.milestone_title,
          quantity: 1,
          unitPrice: subtotalINR,
          taxRatePercent: taxRate,
          amount: subtotalINR,
        },
      ],
      taxType: req.is_interstate ? "INTER_STATE" : "INTRA_STATE",
      taxRatePercent: taxRate,
      subtotal: subtotalINR,
      cgstAmount: cgstINR,
      sgstAmount: sgstINR,
      igstAmount: igstINR,
      totalTaxAmount: cgstINR + sgstINR + igstINR,
      totalPayable: verifiedINR,
      status: "paid",
      amountPaid: verifiedINR,
      amountDue: 0,
      notes: `Verified via Axis Bank DKIM Alert · UTR ${utr} · ${WATCHER_UPI_CONFIG.RECEIVING_BANK_LABEL}`,
    };

    const receiptData: PaymentReceiptData = {
      receiptNumber,
      invoiceNumber,
      datePaid: formattedDate,
      placeOfSupply: invoiceData.placeOfSupply,
      milestoneRef: req.milestone_title,
      client: invoiceData.client,
      items: invoiceData.items,
      taxType: invoiceData.taxType,
      taxRatePercent: taxRate,
      subtotal: subtotalINR,
      cgstAmount: cgstINR,
      sgstAmount: sgstINR,
      igstAmount: igstINR,
      totalTaxAmount: invoiceData.totalTaxAmount,
      totalAmount: verifiedINR,
      amountPaid: verifiedINR,
      remainingBalance: 0,
      paymentHistory: [
        {
          paymentMethod: "UPI / Direct Bank Transfer",
          paymentDate: formattedDate,
          utrReference: utr,
          receivingBankRef: WATCHER_UPI_CONFIG.RECEIVING_BANK_LABEL,
          amountPaid: verifiedINR,
          receiptNumber,
        },
      ],
      notes: `Official Payment Receipt · Verified bank alert UTR ${utr}.`,
    };

    const invoicePdf = await generateTaxInvoicePdf(invoiceData);
    const receiptPdf = await generatePaymentReceiptPdf(receiptData);

    const invoiceStoragePath = `financial-docs/${paymentRequestId}/${invoiceNumber}.pdf`;
    const receiptStoragePath = `financial-docs/${paymentRequestId}/${receiptNumber}.pdf`;

    await Promise.all([
      supabaseAdmin.storage.from(DOCUMENTS_BUCKET).upload(invoiceStoragePath, invoicePdf.buffer, {
        contentType: "application/pdf",
        upsert: true,
      }),
      supabaseAdmin.storage.from(DOCUMENTS_BUCKET).upload(receiptStoragePath, receiptPdf.buffer, {
        contentType: "application/pdf",
        upsert: true,
      }),
    ]);

    const [{ data: invoiceDoc }, { data: receiptDoc }] = await Promise.all([
      supabaseAdmin
        .from("financial_documents")
        .insert({
          payment_request_id: paymentRequestId,
          doc_type: "invoice",
          document_number: invoiceNumber,
          title: `Tax Invoice - ${req.milestone_title}`,
          storage_path: invoiceStoragePath,
          sha256_hash: invoicePdf.sha256,
          byte_size: invoicePdf.bytes.length,
          client_id: req.client_id,
          proposal_id: req.proposal_id,
          contract_id: req.contract_id,
          status: "issued",
          issued_at: now.toISOString(),
        })
        .select("id")
        .single(),
      supabaseAdmin
        .from("financial_documents")
        .insert({
          payment_request_id: paymentRequestId,
          doc_type: "receipt",
          document_number: receiptNumber,
          title: `Payment Receipt - ${req.milestone_title}`,
          storage_path: receiptStoragePath,
          sha256_hash: receiptPdf.sha256,
          byte_size: receiptPdf.bytes.length,
          client_id: req.client_id,
          proposal_id: req.proposal_id,
          contract_id: req.contract_id,
          status: "issued",
          issued_at: now.toISOString(),
        })
        .select("id")
        .single(),
    ]);

    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL ||
      process.env.NEXT_PUBLIC_SITE_URL ||
      "https://www.logicintelligencetechnologies.in";

    const invoiceDownloadUrl = invoiceDoc?.id ? `${baseUrl}/api/documents/financial/${invoiceDoc.id}` : `${baseUrl}/payment/${req.secure_token}`;
    const receiptDownloadUrl = receiptDoc?.id ? `${baseUrl}/api/documents/financial/${receiptDoc.id}` : `${baseUrl}/payment/${req.secure_token}`;

    await supabaseAdmin
      .from("engagement_payment_requests")
      .update({
        invoice_id: invoiceDoc?.id || null,
        receipt_id: receiptDoc?.id || null,
      })
      .eq("id", paymentRequestId);

    if (clientEmail) {
      await sendEmail({
        to: clientEmail,
        subject: `Payment Verified & Official Documents Issued (${invoiceNumber} & ${receiptNumber})`,
        from: "hello",
        category: "transactional",
        templateKey: "payment-verified-dual-document",
        attachments: [
          { filename: `${invoiceNumber}.pdf`, content: Buffer.from(invoicePdf.bytes), contentType: "application/pdf" },
          { filename: `${receiptNumber}.pdf`, content: Buffer.from(receiptPdf.bytes), contentType: "application/pdf" },
        ],
        react: React.createElement(PaymentVerifiedDualDocumentEmail, {
          recipientName: clientName,
          milestoneTitle: req.milestone_title,
          amountPaid: formatINR(verifiedINR),
          paymentDate: formattedDate,
          utrReference: utr,
          bankCreditReference: utr,
          invoiceDownloadUrl,
          receiptDownloadUrl,
          stageNumber: req.stage_number || 6,
          nextStageUrl: `${baseUrl}/payment/${req.secure_token}`,
        }),
      }).catch((e) => console.warn("[reconcile-documents] email warning:", e));
    }
  } catch (postErr) {
    console.warn("[reconcile-documents] Post-RPC PDF/email generation warning:", postErr);
  }

  return { ok: true };
}
