import Link from "next/link";
import { CalendarClock, Video, Mail, FileText, User, Phone, Building2, Receipt, Hash, MessageSquare } from "lucide-react";
import { formatPaise } from "@/config/catalog";
import { formatConsultationDateTime } from "@/lib/calendar/consultation-ics";
import { COMPANY, whatsappChatUrl } from "@/config/company";
import { RememberSent } from "@/components/shared/AlreadySent";
import type { PaymentOrderRow } from "@/lib/payments/checkout";

export interface ConsultationBooking {
  consultation_type: string | null;
  slot_time: string | null;
  timezone: string | null;
  duration_minutes: number | null;
  company: string | null;
}

/** Hides most of an email or phone: this page is reachable by anyone holding the link. */
function maskEmail(email: string): string {
  const [user, domain] = email.split("@");
  if (!domain) return email;
  return `${user.slice(0, 2)}${"•".repeat(Math.max(2, Math.min(6, user.length - 2)))}@${domain}`;
}
function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 6) return phone;
  return `${"•".repeat(digits.length - 4)}${digits.slice(-4)}`;
}

const STEPS = [
  { icon: Mail, title: "Receipt emailed", body: "Your invoice and payment receipt are in your inbox." },
  { icon: CalendarClock, title: "Slot confirmed by our team", body: "We check your preferred time and confirm it, or suggest the nearest free slot." },
  { icon: Video, title: "Google Meet link", body: "We will send you the Google Meet link shortly, by email." },
  { icon: FileText, title: "Written quotation", body: "After the call you get a written scope and quotation with a secure payment link." },
];

export default function ConsultationConfirmed({ order, booking }: { order: PaymentOrderRow; booking: ConsultationBooking | null }) {
  const firstName = order.customer_name.trim().split(/\s+/)[0] || "there";
  const topic = booking?.consultation_type || (order.requirements as { timeline?: string } | null)?.timeline || "Consultation";
  const slot = booking?.slot_time ? formatConsultationDateTime(booking.slot_time, booking.timezone || "Asia/Kolkata") : null;
  const paidAt = order.paid_at
    ? new Date(order.paid_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }) + " IST"
    : null;

  const details: Array<{ icon: typeof User; label: string; value: string }> = [
    { icon: User, label: "Name", value: order.customer_name },
    { icon: Mail, label: "Email", value: maskEmail(order.customer_email) },
    ...(order.customer_phone ? [{ icon: Phone, label: "Phone", value: maskPhone(order.customer_phone) }] : []),
    ...((booking?.company || order.company_name) ? [{ icon: Building2, label: "Company", value: (booking?.company || order.company_name) as string }] : []),
    { icon: MessageSquare, label: "Topic", value: topic },
    { icon: CalendarClock, label: "Preferred slot", value: slot ?? "We will agree a time with you by email" },
    ...(booking?.duration_minutes ? [{ icon: Video, label: "Duration", value: `${booking.duration_minutes} minutes on Google Meet` }] : []),
  ];

  const payment: Array<{ icon: typeof User; label: string; value: string }> = [
    { icon: Receipt, label: "Amount paid", value: formatPaise(order.total_paise, { decimals: true }) },
    { icon: Hash, label: "Order", value: order.order_reference },
    ...(order.cashfree_payment_id ? [{ icon: Hash, label: "Payment ID", value: order.cashfree_payment_id }] : []),
    ...(paidAt ? [{ icon: CalendarClock, label: "Paid on", value: paidAt }] : []),
  ];

  return (
    <main className="px-4 py-14 sm:py-20">
      {booking?.slot_time ? <RememberSent form="consultation" id={order.booking_id ?? undefined} note={slot ?? undefined} until={booking.slot_time} /> : null}
      <div className="max-w-3xl mx-auto">
        <div className="text-center">
          <div className="relative mx-auto w-24 h-24 lit-confirm-badge">
            <span className="lit-confirm-halo absolute inset-0 rounded-full bg-emerald-200/70 blur-xl" aria-hidden />
            <svg viewBox="0 0 56 56" className="relative w-24 h-24" role="img" aria-label="Booking confirmed">
              <circle cx="28" cy="28" r="26" fill="#ECFDF5" />
              <circle className="lit-confirm-ring" cx="28" cy="28" r="26" fill="none" stroke="#059669" strokeWidth="2.5" />
              <path className="lit-confirm-tick" d="M17 29l7 7 15-16" fill="none" stroke="#059669" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <p className="lit-confirm-up mt-6 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700" style={{ animationDelay: ".9s" }}>
            Payment received
          </p>
          <h1 className="lit-confirm-up mt-2 text-2xl sm:text-4xl font-bold font-heading tracking-tight text-[var(--lit-navy,#0B2545)]" style={{ animationDelay: "1s" }}>
            Your consultation is booked, {firstName}
          </h1>
          <p className="lit-confirm-up mt-3 text-sm sm:text-base text-slate-600 max-w-xl mx-auto leading-relaxed" style={{ animationDelay: "1.1s" }}>
            Thank you for booking with {COMPANY.nameOnOneLine}. We will send you the Google Meet link shortly.
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          <section className="lit-confirm-up rounded-2xl bg-white border border-[var(--lit-border-light,#DFE7EF)] shadow-sm p-5 sm:p-6" style={{ animationDelay: "1.2s" }}>
            <h2 className="text-sm font-semibold text-[var(--lit-navy,#0B2545)] mb-4">Booking details</h2>
            <dl className="space-y-3">
              {details.map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-start gap-3 text-sm">
                  <Icon className="w-4 h-4 mt-0.5 text-[#6D4AFF] shrink-0" aria-hidden />
                  <dt className="w-28 shrink-0 text-slate-500">{label}</dt>
                  <dd className="min-w-0 font-medium text-slate-900 break-words">{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="lit-confirm-up rounded-2xl bg-white border border-[var(--lit-border-light,#DFE7EF)] shadow-sm p-5 sm:p-6" style={{ animationDelay: "1.3s" }}>
            <h2 className="text-sm font-semibold text-[var(--lit-navy,#0B2545)] mb-4">Payment</h2>
            <dl className="space-y-3">
              {payment.map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-start gap-3 text-sm">
                  <Icon className="w-4 h-4 mt-0.5 text-[#6D4AFF] shrink-0" aria-hidden />
                  <dt className="w-24 shrink-0 text-slate-500">{label}</dt>
                  <dd className="min-w-0 font-medium text-slate-900 [overflow-wrap:anywhere] tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-xs text-slate-500 leading-relaxed">
              Paid securely through Logic&nbsp;Intelligence&nbsp;Technologies. Keep the order number for any questions about this payment.
            </p>
          </section>
        </div>

        <section className="lit-confirm-up mt-5 rounded-2xl bg-[#F7F5FF] border border-[#E4DDFF] p-5 sm:p-6" style={{ animationDelay: "1.4s" }}>
          <h2 className="text-sm font-semibold text-[var(--lit-navy,#0B2545)] mb-4">What happens next</h2>
          <ol className="grid gap-4 sm:grid-cols-2">
            {STEPS.map(({ icon: Icon, title, body }, i) => (
              <li key={title} className="flex gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white ring-1 ring-[#E4DDFF] text-[#6D4AFF]">
                  <Icon className="w-4 h-4" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900">
                    <span className="text-[#6D4AFF] mr-1">{i + 1}.</span>
                    {title}
                  </p>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mt-0.5">{body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <div className="lit-confirm-up mt-8 flex flex-col sm:flex-row gap-3 justify-center" style={{ animationDelay: "1.5s" }}>
          <Link href="/settings/billing" className="lit-btn lit-btn-primary justify-center">View in Settings › Billing</Link>
          <a
            href={whatsappChatUrl(`Hi LIT, I booked a consultation. My order number is ${order.order_reference}.`)}
            target="_blank"
            rel="noopener noreferrer"
            className="lit-btn lit-btn-secondary justify-center"
          >
            Message us on WhatsApp
          </a>
          <Link href="/" className="lit-btn lit-btn-secondary justify-center">Back to home</Link>
        </div>
      </div>
    </main>
  );
}
