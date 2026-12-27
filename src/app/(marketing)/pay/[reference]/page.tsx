import { RememberSent } from "@/components/shared/AlreadySent";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Clock, AlertTriangle, XCircle } from "lucide-react";
import { getOrderByReference, settleCashfreePayment } from "@/lib/payments/checkout";
import { formatPaise } from "@/config/catalog";
import RetryPaymentButton from "./retry-payment-button";
import ConsultationConfirmed, { type ConsultationBooking } from "./consultation-confirmed";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Payment status", robots: { index: false, follow: false } };

type View = "paid" | "processing" | "failed" | "review";

export default async function PayStatusPage({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  let order = await getOrderByReference(reference);
  if (!order) notFound();

  // Re-check with Cashfree when the order is not settled yet (never trusts the URL).
  if (order.status !== "paid" && order.cashfree_order_id) {
    try {
      order = (await settleCashfreePayment(order)).order;
    } catch {
      /* show the stored state */
    }
  }

  const view: View =
    order.status === "paid" ? "paid" : order.status === "review" ? "review" : order.status === "failed" || order.status === "expired" ? "failed" : "processing";

  if (view === "paid" && order.purpose === "consultation") {
    let booking: ConsultationBooking | null = null;
    if (order.booking_id) {
      const { data } = await supabaseAdmin
        .from("bookings")
        .select("consultation_type, slot_time, timezone, duration_minutes, company")
        .eq("id", order.booking_id)
        .maybeSingle();
      booking = (data as ConsultationBooking | null) ?? null;
    }
    return <ConsultationConfirmed order={order} booking={booking} />;
  }

  let enquiryId: string | undefined;
  if (view === "paid" && order.purpose === "project_enquiry") {
    const { data } = await supabaseAdmin.from("contact_leads").select("id").eq("payment_order_id", order.id).limit(1).maybeSingle();
    enquiryId = data?.id;
  }

  const copy: Record<View, { icon: React.ReactNode; title: string; body: string }> = {
    paid: {
      icon: <CheckCircle2 className="w-12 h-12 text-emerald-600" />,
      title: "Payment received",
      body: `Thank you, ${order.customer_name.split(" ")[0]}. Your invoice and receipt have been emailed to ${order.customer_email}.`,
    },
    processing: {
      icon: <Clock className="w-12 h-12 text-[#1565C0]" />,
      title: "Confirming your payment",
      body: "Your bank is still confirming this payment. This page updates on refresh, and we email you as soon as it is confirmed. Please do not pay again.",
    },
    failed: {
      icon: <XCircle className="w-12 h-12 text-rose-600" />,
      title: "Payment not completed",
      body: "No money was taken for this attempt, or it will be returned by your bank automatically. You can try again below.",
    },
    review: {
      icon: <AlertTriangle className="w-12 h-12 text-amber-600" />,
      title: "We are checking this payment",
      body: "Something about this payment needs a manual check. Our team has been notified and will contact you within one business day.",
    },
  };
  const c = copy[view];

  return (
    <main className="min-h-[70vh] px-4 py-20 sm:py-28">
      {enquiryId ? <RememberSent form="enquiry" id={enquiryId} /> : null}
      <div className="max-w-xl mx-auto text-center rounded-3xl bg-white border border-[var(--lit-border-light,#DFE7EF)] shadow-sm p-8 sm:p-12">
        <div className="flex justify-center mb-5">{c.icon}</div>
        <h1 className="text-2xl font-bold font-poppins text-[var(--lit-navy,#0B2545)]">{c.title}</h1>
        <p className="mt-3 text-sm text-slate-600 leading-relaxed">{c.body}</p>

        <dl className="mt-8 text-left text-sm rounded-2xl bg-[#F5F9FD] border border-[var(--lit-border-light,#DFE7EF)] divide-y divide-[var(--lit-border-light,#DFE7EF)]">
          <Row label="Order" value={order.order_reference} />
          <Row label="Item" value={order.item_name} />
          <Row label="Total" value={formatPaise(order.total_paise, { decimals: true })} />
          {order.cashfree_payment_id ? <Row label="Payment ID" value={order.cashfree_payment_id} /> : null}
        </dl>

        <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
          {view === "failed" ? <RetryPaymentButton reference={order.order_reference} totalPaise={order.total_paise} /> : null}
          {view === "processing" ? (
            <Link href={`/pay/${order.order_reference}`} className="lit-btn lit-btn-primary justify-center">
              Refresh status
            </Link>
          ) : null}
          <Link href="/" className="lit-btn lit-btn-secondary justify-center">
            Back to home
          </Link>
        </div>
      </div>
    </main>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 px-4 py-3">
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-medium text-slate-900 text-right break-all">{value}</dd>
    </div>
  );
}
