import Link from "next/link";
import { CheckCircle2, Clock, Lock } from "lucide-react";
import type { EngagementPaymentRequest } from "@/types/payments";

const inr = (paise: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2 }).format(paise / 100);

interface Props {
  title: string;
  description: string;
  request: EngagementPaymentRequest | null;
  /** The step is finished, for example because the plan was paid in full at the start. */
  alreadyPaid?: boolean;
}

/**
 * Payment step inside the client portal. The actual payment happens on the
 * secure /payment/[token] page through Cashfree; this card shows the amount
 * and status and links there.
 */
export default function StagePaymentCard({ title, description, request, alreadyPaid = false }: Props) {
  if (!request) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
        <p className="flex items-center gap-2 font-semibold text-slate-900">
          <Clock className="w-5 h-5 text-amber-600" /> {title}
        </p>
        <p className="mt-2 text-sm text-slate-600">
          {alreadyPaid
            ? "This payment is complete. Nothing more is due at this step."
            : "Your payment link appears here once the project price is agreed. We also email it to you."}
        </p>
      </section>
    );
  }

  const paid = request.status === "approved";
  const gst = request.cgst_paise + request.sgst_paise + request.igst_paise;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
      <h3 className="text-lg font-bold text-slate-900">{title}</h3>
      <p className="mt-1 text-sm text-slate-600">{description}</p>
      <dl className="mt-5 grid grid-cols-3 gap-3 text-sm">
        <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
          <dt className="text-[11px] uppercase tracking-wider text-slate-500">Amount</dt>
          <dd className="font-semibold text-slate-900">{inr(request.total_payable_paise - gst)}</dd>
        </div>
        <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
          <dt className="text-[11px] uppercase tracking-wider text-slate-500">GST</dt>
          <dd className="font-semibold text-slate-900">{gst > 0 ? inr(gst) : "Not charged"}</dd>
        </div>
        <div className="rounded-xl bg-blue-50/60 border border-blue-100 p-3">
          <dt className="text-[11px] uppercase tracking-wider text-[#1565C0]">Total</dt>
          <dd className="font-bold text-[var(--lit-navy,#0B2545)]">{inr(request.total_payable_paise)}</dd>
        </div>
      </dl>
      {paid ? (
        <p className="mt-5 flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-sm font-semibold text-emerald-800">
          <CheckCircle2 className="w-5 h-5" /> Paid. Your invoice and receipt were emailed to you.
        </p>
      ) : (
        <Link href={`/payment/${request.secure_token}`} className="lit-btn-pay mt-5">
          <Lock className="w-4 h-4" aria-hidden />
          <span>Pay {inr(request.total_payable_paise)} securely</span>
        </Link>
      )}
    </section>
  );
}
