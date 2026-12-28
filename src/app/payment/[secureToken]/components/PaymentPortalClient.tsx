"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Download, Lock, ShieldCheck } from "lucide-react";
import CheckoutDialog, { type CheckoutItem } from "@/components/checkout/checkout-dialog";
import type { PaymentRequestWithDetails } from "@/types/payments";

interface Props {
  paymentData: PaymentRequestWithDetails;
}

const inr = (paise: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: paise % 100 ? 2 : 0 }).format(paise / 100);

/**
 * Milestone payment page for quotations and engagements. The amount is fixed
 * by the payment request on the server; the client only confirms details and
 * pays on our payment page.
 */
export function PaymentPortalClient({ paymentData }: Props) {
  const { request, billing, documents, company } = paymentData;
  const [checkout, setCheckout] = useState<CheckoutItem | null>(null);

  const isPaid = request.status === "approved";
  const isClosed = request.status === "cancelled" || request.status === "rejected";
  const gstPaise = request.cgst_paise + request.sgst_paise + request.igst_paise;
  const invoice = documents.find((d) => d.doc_type === "invoice");
  const receipt = documents.find((d) => d.doc_type === "receipt");
  const stageLabel = request.stage_number === 8 ? "Final payment" : "Advance payment";

  function openCheckout() {
    setCheckout({
      purpose: "quotation_milestone",
      slug: "quotation-milestone",
      paymentToken: request.secure_token,
      intake: "none",
      title: request.milestone_title || stageLabel,
      subtitle: `${stageLabel} · ${company?.enterprise_name ?? "Logic Intelligence Technologies"}`,
      basePaise: request.total_payable_paise - gstPaise,
      gstPaise,
      totalPaise: request.total_payable_paise,
      prefill: billing
        ? {
            name: billing.legal_name,
            company: billing.company_name ?? "",
            email: billing.email,
            phone: billing.phone,
            gstin: billing.client_gstin ?? "",
            address: [billing.address_line1, billing.address_line2].filter(Boolean).join(", "),
            city: billing.city,
            state: billing.state,
            postalCode: billing.postal_code,
          }
        : undefined,
    });
  }

  return (
    <main className="min-h-screen bg-[#F5F9FD] pt-28 sm:pt-36 pb-20 px-4">
      <div className="max-w-xl mx-auto">
        <p className="text-center font-mono text-xs font-semibold tracking-[0.18em] uppercase text-[#1565C0]">{stageLabel}</p>
        <h1 className="mt-2 text-center text-2xl sm:text-3xl font-bold font-poppins text-[var(--lit-navy,#0B2545)]">
          {request.milestone_title || "Project payment"}
        </h1>

        <section className="mt-8 rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-6 sm:p-8 shadow-sm lit-liquid-glass">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-600">One half of the price</dt>
              <dd className="font-semibold text-slate-900">{inr(request.subtotal_paise)}</dd>
            </div>
            {request.discount_paise > 0 ? (
              <div className="flex justify-between text-emerald-700">
                <dt>Your paid enquiry</dt>
                <dd>−{inr(request.discount_paise)}</dd>
              </div>
            ) : null}
            {request.igst_paise > 0 ? (
              <div className="flex justify-between">
                <dt className="text-slate-600">IGST</dt>
                <dd className="text-slate-900">{inr(request.igst_paise)}</dd>
              </div>
            ) : (
              <>
                <div className="flex justify-between">
                  <dt className="text-slate-600">CGST</dt>
                  <dd className="text-slate-900">{inr(request.cgst_paise)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-600">SGST</dt>
                  <dd className="text-slate-900">{inr(request.sgst_paise)}</dd>
                </div>
              </>
            )}
            <div className="flex justify-between border-t border-[var(--lit-border-light,#DFE7EF)] pt-3 mt-3 text-base">
              <dt className="font-bold text-[var(--lit-navy,#0B2545)]">Total</dt>
              <dd className="font-bold text-[var(--lit-navy,#0B2545)]">{inr(request.total_payable_paise)}</dd>
            </div>
          </dl>

          {isPaid ? (
            <div className="mt-6 rounded-xl bg-emerald-50 border border-emerald-200 p-4">
              <p className="flex items-center gap-2 font-semibold text-emerald-800">
                <CheckCircle2 className="w-5 h-5" /> Payment received — thank you
              </p>
              <div className="mt-3 flex flex-wrap gap-3">
                {invoice ? (
                  <a href={`/api/documents/invoice/${invoice.id}/pdf`} className="lit-btn lit-btn-secondary">
                    <Download className="w-4 h-4" aria-hidden /> Invoice
                  </a>
                ) : null}
                {receipt ? (
                  <a href={`/api/documents/receipt/${receipt.id}/pdf`} className="lit-btn lit-btn-secondary">
                    <Download className="w-4 h-4" aria-hidden /> Receipt
                  </a>
                ) : null}
              </div>
            </div>
          ) : isClosed ? (
            <p className="mt-6 rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900">
              This payment request is no longer active. Please contact us for an updated link.
            </p>
          ) : (
            <>
              <button type="button" onClick={openCheckout} className="lit-btn-pay w-full mt-6">
                <Lock className="w-4 h-4" aria-hidden />
                <span>Pay {inr(request.total_payable_paise)} securely</span>
              </button>
              <p className="mt-3 text-center text-xs text-slate-500">
                UPI, cards, netbanking and wallets via Logic&nbsp;Intelligence&nbsp;Technologies. Your invoice and receipt are emailed as soon as the payment is confirmed.
              </p>
            </>
          )}
        </section>

        <p className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          LIT never sees your card or UPI details. Questions? <Link href="/contact" className="text-[#1565C0] underline">Contact us</Link>
        </p>
      </div>
      <CheckoutDialog item={checkout} onClose={() => setCheckout(null)} />
    </main>
  );
}
