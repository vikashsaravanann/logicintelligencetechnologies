"use client";

import Link from "next/link";
import { CalendarCheck, CreditCard, Download, FileText, Receipt } from "lucide-react";
import { EmptyNote, Row, Section, StatusPill, fmtDate, fmtRupees, linkBtn } from "./shared";

const PURPOSE: Record<string, string> = {
  consultation: "Consultation booking",
  service_starter: "Service starting plan",
  maintenance: "Maintenance plan",
  agent_plan: "AI agent plan",
  voice_plan: "AI voice agent plan",
  chatbot_channel: "Chatbot channel",
  healthcare_plan: "Health Care plan",
  quotation_milestone: "Quotation milestone",
  project_enquiry: "Project enquiry review",
};

type Payment = {
  id: string; order_reference: string; purpose: string; item_name: string; total_paise: number;
  status: string; payment_method: string | null; paid_at: string | null; created_at: string; receipt_id: string | null;
};
type Booking = { id: string; consultation_type: string | null; slot_time: string | null; status: string | null; created_at: string };
type Invoice = {
  id: string; invoice_code: string | null; description: string | null; amount: number | string; currency: string | null;
  status: string | null; due_date: string | null; paid_at: string | null; created_at: string;
};

export function BillingTab({ payments, bookings, invoices }: { payments: Payment[]; bookings: Booking[]; invoices: Invoice[] }) {
  const paid = payments.filter((p) => p.status === "paid" || p.status === "fulfilled");
  const total = paid.reduce((sum, p) => sum + Number(p.total_paise || 0), 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          { k: "Total paid", v: fmtRupees(total) },
          { k: "Payments", v: String(paid.length) },
          { k: "Consultations", v: String(bookings.length) },
        ].map((s) => (
          <div key={s.k} className="flex flex-col items-center justify-center rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white px-4 py-4 text-center shadow-2xs">
            <p className="font-mono text-2xl font-bold text-[var(--lit-navy,#0B2545)]">{s.v}</p>
            <p className="mt-1 text-[11px] font-bold uppercase tracking-wider text-[var(--lit-text-muted,#52677C)]">{s.k}</p>
          </div>
        ))}
      </div>

      <Section title="Payments" icon={CreditCard} count={payments.length}>
        {payments.length === 0 ? (
          <EmptyNote>Online payments you make through Logic&nbsp;Intelligence&nbsp;Technologies (consultations, service plans, maintenance) appear here with their receipts.</EmptyNote>
        ) : (
          <ul className="space-y-2.5">
            {payments.map((p) => (
              <Row
                key={p.id}
                title={p.item_name || PURPOSE[p.purpose] || "Payment"}
                meta={`${PURPOSE[p.purpose] ?? p.purpose} · ${p.order_reference} · ${fmtDate(p.paid_at || p.created_at)}${p.payment_method ? ` · ${p.payment_method.toUpperCase()}` : ""}`}
                right={
                  <>
                    <span className="font-mono text-base font-bold text-[var(--lit-navy,#0B2545)]">{fmtRupees(p.total_paise)}</span>
                    <StatusPill status={p.status === "fulfilled" ? "paid" : p.status} />
                    {p.receipt_id ? (
                      <a href={`/api/documents/receipt/${p.receipt_id}/pdf`} className={linkBtn} aria-label="Download receipt">
                        <Download className="h-3.5 w-3.5" aria-hidden /> Receipt
                      </a>
                    ) : null}
                  </>
                }
              />
            ))}
          </ul>
        )}
      </Section>

      <Section title="Consultation bookings" icon={CalendarCheck} count={bookings.length}>
        {bookings.length === 0 ? (
          <EmptyNote action={<Link href="/book-consultation" className={linkBtn}>Book a consultation — ₹49</Link>}>
            You have not booked a consultation yet.
          </EmptyNote>
        ) : (
          <ul className="space-y-2.5">
            {bookings.map((b) => (
              <Row
                key={b.id}
                title={b.consultation_type || "Consultation"}
                meta={b.slot_time ? `Scheduled ${new Date(b.slot_time).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}` : `Booked ${fmtDate(b.created_at)}`}
                right={<StatusPill status={b.status} />}
              />
            ))}
          </ul>
        )}
      </Section>

      <Section title="Invoices" icon={FileText} count={invoices.length}>
        {invoices.length === 0 ? (
          <EmptyNote>Project and milestone invoices issued by Logic&nbsp;Intelligence&nbsp;Technologies appear here.</EmptyNote>
        ) : (
          <ul className="space-y-2.5">
            {invoices.map((inv) => (
              <Row
                key={inv.id}
                title={inv.invoice_code || "Invoice"}
                meta={`${inv.description ? `${inv.description} · ` : ""}${inv.paid_at ? `Paid ${fmtDate(inv.paid_at)}` : `Due ${fmtDate(inv.due_date)}`}`}
                right={
                  <>
                    <span className="font-mono text-base font-bold text-[var(--lit-navy,#0B2545)]">
                      {(inv.currency || "INR") === "INR" ? "₹" : `${inv.currency} `}
                      {Number(inv.amount || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                    </span>
                    <StatusPill status={inv.status} />
                  </>
                }
              />
            ))}
          </ul>
        )}
      </Section>

      <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-[var(--lit-text-muted,#52677C)]">
        <Receipt className="h-3.5 w-3.5" aria-hidden /> Payments are processed securely by Logic&nbsp;Intelligence&nbsp;Technologies. Receipts are also emailed to you.
      </p>
    </div>
  );
}
