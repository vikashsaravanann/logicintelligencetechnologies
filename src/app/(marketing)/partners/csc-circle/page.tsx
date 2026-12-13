import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, CalendarCheck, Handshake } from "lucide-react";
import BackButton from "@/components/navigation/back-button";
import JsonLd from "@/components/seo/json-ld";
import { breadcrumb } from "@/lib/seo/schema";

export const metadata: Metadata = {
  title: "CSC Circle — Official Technology Partner | Logic Intelligence Technologies",
  description:
    "Logic Intelligence Technologies is the official technology partner of CSC Circle (Coimbatore Startup Community) and built its event, ticketing, payments and member platform.",
  alternates: { canonical: "/partners/csc-circle" },
};

const BUILT = [
  "Event pages and online ticketing",
  "Online payments through Cashfree, with automatic confirmation",
  "QR tickets and check-in at the venue",
  "Member accounts and a member portal",
  "Email and WhatsApp notifications for registrations and reminders",
  "Admin tools to manage events, attendees and payments",
];

const HOW = [
  "A member finds an event and registers online.",
  "They pay securely and get a QR ticket by email instantly.",
  "At the venue, the team scans the QR code to check them in.",
  "Organisers see registrations, payments and attendance live.",
];

export default function CscCirclePartnerPage() {
  return (
    <main id="main-content" tabIndex={-1} className="min-h-screen bg-white text-[var(--lit-ink,#121826)] pt-28 sm:pt-36 pb-20">
      <JsonLd
        data={breadcrumb([
          { name: "Home", path: "/" },
          { name: "Products", path: "/products" },
          { name: "CSC Circle", path: "/partners/csc-circle" },
        ])}
      />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        <BackButton fallbackHref="/products" label="Back to Products" inline />

        <header className="flex flex-col sm:flex-row items-center sm:items-start gap-6 text-center sm:text-left">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/logos/products/csc.webp" alt="CSC Circle logo" width={112} height={112} className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl object-cover border border-[#DFE7EF] shadow-xs" />
          <div className="space-y-3">
            <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#1565C0]">
              <Handshake className="w-4 h-4" aria-hidden /> Official Technology Partner
            </span>
            <h1 className="text-3xl sm:text-5xl font-display font-extrabold text-[#121826] tracking-tight leading-[1.08]">CSC Circle</h1>
            <p className="text-base sm:text-lg text-[var(--lit-text-muted,#52677C)] leading-relaxed max-w-2xl">
              CSC Circle is the Coimbatore Startup Community. Logic Intelligence Technologies is its official technology partner: we
              designed, built and run the platform members use to discover events, buy tickets and check in.
            </p>
          </div>
        </header>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-3xl border border-[#DFE7EF] bg-white p-7 shadow-xs">
            <h2 className="text-lg font-bold font-display text-[var(--lit-navy,#0B2545)] mb-4">What we built</h2>
            <ul className="space-y-3">
              {BUILT.map((b) => (
                <li key={b} className="flex items-start gap-3 text-sm">
                  <CheckCircle2 className="w-4 h-4 text-[#1FA9A2] shrink-0 mt-0.5" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-3xl border border-[#DFE7EF] bg-[#F7F9FC] p-7 shadow-xs">
            <h2 className="text-lg font-bold font-display text-[var(--lit-navy,#0B2545)] mb-4">How it works</h2>
            <ol className="space-y-3">
              {HOW.map((step, i) => (
                <li key={step} className="flex items-start gap-3 text-sm">
                  <span className="inline-flex w-6 h-6 shrink-0 items-center justify-center rounded-full bg-[#E7F3FF] text-[#1565C0] text-xs font-bold">{i + 1}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="rounded-3xl border border-[#DFE7EF] bg-white p-8 text-center shadow-xs">
          <h2 className="text-xl sm:text-2xl font-bold font-display text-[var(--lit-navy,#0B2545)]">Need the same for your community or events?</h2>
          <p className="mt-2 text-sm text-[var(--lit-text-muted,#52677C)] max-w-xl mx-auto">
            We build event, ticketing and membership platforms with online payments. Book a ₹49 consultation and we will send a quotation.
          </p>
          <Link href={`/book-consultation?topic=${encodeURIComponent("Event & membership platform (like CSC Circle)")}`} className="lit-btn lit-btn-primary mt-6 inline-flex">
            <CalendarCheck className="w-4 h-4" aria-hidden /> Book Consultation — ₹49
          </Link>
        </section>
      </div>
    </main>
  );
}
