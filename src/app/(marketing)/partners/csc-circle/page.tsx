import { QuickAnswer } from "@/components/seo/quick-answer";
import { QUICK_ANSWERS } from "@/lib/seo/quick-answers";
import JsonLd from "@/components/seo/json-ld";
import { cscNode, founderNode, organizationNode } from "@/lib/seo/schema";
import type { Metadata } from "next";
import Link from "next/link";
import {
  CheckCircle2,
  CalendarCheck,
  Handshake,
  Users,
  Ticket,
  CreditCard,
  ShieldCheck,
  LayoutDashboard,
  Sparkles,
} from "lucide-react";
import BackButton from "@/components/navigation/back-button";
import { oneLineText } from "@/lib/brand-name";

export const metadata: Metadata = {
  title: "CSC Circle — Official Technology Partner | LIT",
  description:
    "LIT is the official technology partner of the Coimbatore Startup Community (CSC Circle) and built its member, event, ticketing and payments platform.",
  alternates: { canonical: "/partners/csc-circle" },
  openGraph: {
    title: "CSC Circle × Logic Intelligence Technologies",
    description:
      "How LIT, the official technology partner of the Coimbatore Startup Community, built the CSC Circle platform for members, events and payments.",
    url: "/partners/csc-circle",
    images: ["/images/logos/products/csc.webp"],
  },
};

const AT_A_GLANCE = [
  { label: "Partner", value: "Coimbatore Startup Community (CSC)" },
  { label: "LIT's role", value: "Official Technology Partner" },
  { label: "Scope", value: "Design, build, hosting and support" },
];

/** Capability groups. Every item below exists in the live CSC Circle codebase. */
const MODULES = [
  {
    icon: Users,
    title: "Members",
    items: [
      "Member sign-up, onboarding survey and profiles",
      "Public member directory and individual member pages",
      "Digital member ID card",
      "Startup profiles, opportunities and collaboration requests",
    ],
  },
  {
    icon: Ticket,
    title: "Events",
    items: [
      "Event pages with registration and RSVP",
      "QR passes sent by email after registration",
      "QR check-in at the venue",
      "Attendee history on each member's profile",
    ],
  },
  {
    icon: CreditCard,
    title: "Payments",
    items: [
      "Paid tickets and memberships through Logic Intelligence Technologies",
      "Server-side order creation and signed webhook verification",
      "Automatic confirmation once a payment is verified",
      "Consultation bookings with online payment",
    ],
  },
  {
    icon: LayoutDashboard,
    title: "Community admin",
    items: [
      "Admin workspace with team invitations and roles",
      "Event, registration and payment management",
      "Announcements, updates and website content editing",
      "Digital agreements that members sign online",
    ],
  },
];

const HOW = [
  "A founder or student joins CSC Circle and completes a short onboarding.",
  "They find an event, register and, if it is paid, pay securely online.",
  "Their QR pass arrives by email and is scanned at the door.",
  "Organisers see members, registrations, payments and attendance in one place.",
];

const TRUST = [
  "Row-level security in the database, so members see only their own data",
  "Payments verified on the server, never trusted from the browser",
  "Personal data handled in line with India's DPDP Act, 2023",
  "Clear privacy, terms, security and community-guideline pages",
];

const BENEFITS = [
  "One login for events, the member directory and opportunities",
  "Instant confirmation and a QR pass for every registration",
  "A public profile that helps members find co-founders and partners",
  "A community team that spends its time on people, not spreadsheets",
];

const sectionTitle = "text-2xl sm:text-3xl font-bold font-display text-[var(--lit-navy,#0B2545)] tracking-tight";
const card = "rounded-3xl border border-[#DFE7EF] bg-white p-7 shadow-xs";

export default function CscCirclePartnerPage() {
  return (
    <main id="main-content" tabIndex={-1} className="min-h-screen bg-white text-[var(--lit-ink,#121826)] pt-28 sm:pt-36 pb-20 overflow-x-hidden">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        <JsonLd data={[cscNode(), organizationNode(), founderNode()]} />
        <BackButton fallbackHref="/partners" label="Back to Partners" inline />

        {/* Hero */}
        <header className="flex flex-col items-center text-center gap-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/logos/products/csc.webp" alt="CSC Circle logo" width={128} height={128} className="w-24 h-24 sm:w-32 sm:h-32 rounded-3xl object-cover border border-[#DFE7EF] shadow-xs" />
          <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#1565C0]">
            <Handshake className="w-4 h-4" aria-hidden /> Official Technology Partner
          </span>
          <h1 className="text-3xl sm:text-5xl font-display font-extrabold text-[#121826] tracking-tight leading-[1.08]">
            CSC Circle × <span className="lit-name">Logic&nbsp;Intelligence&nbsp;Technologies</span>
          </h1>
          <p className="text-base sm:text-lg text-[var(--lit-text-muted,#52677C)] leading-relaxed max-w-3xl">
            CSC Circle is the digital home of the Coimbatore Startup Community (CSC), a growing network of founders, students,
            mentors and builders. Logic&nbsp;Intelligence&nbsp;Technologies is CSC&apos;s official technology partner. We designed, built and
            run the platform the community uses for membership, events, ticketing and payments.
          </p>
        </header>

        {/* At a glance */}
        <QuickAnswer question={QUICK_ANSWERS[5].q} answer={QUICK_ANSWERS[5].a} className="px-0 sm:px-0" />

        <section aria-label="Partnership at a glance" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {AT_A_GLANCE.map((f) => (
            <div key={f.label} className="rounded-2xl border border-[#DFE7EF] bg-[#F7F9FC] p-5 text-center">
              <p className="text-[10px] font-mono font-semibold uppercase tracking-[0.18em] text-[#1565C0]">{f.label}</p>
              <p className="mt-2 text-sm font-bold text-[var(--lit-navy,#0B2545)]">{f.value}</p>
            </div>
          ))}
        </section>

        {/* What we built */}
        <section className="space-y-8">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className={sectionTitle}>What we built</h2>
            <p className="mt-3 text-sm sm:text-base text-[var(--lit-text-muted,#52677C)]">
              One platform with four connected parts, built and maintained by the LIT engineering team.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {MODULES.map(({ icon: Icon, title, items }) => (
              <div key={title} className={card}>
                <h3 className="flex items-center gap-2 text-lg font-bold font-display text-[var(--lit-navy,#0B2545)] mb-4">
                  <span className="w-9 h-9 rounded-xl bg-[#E7F3FF] text-[#1565C0] flex items-center justify-center">
                    <Icon className="w-5 h-5" aria-hidden />
                  </span>
                  {oneLineText(title)}
                </h3>
                <ul className="space-y-3">
                  {items.map((b) => (
                    <li key={b} className="flex items-start gap-3 text-sm text-slate-700 leading-relaxed">
                      <CheckCircle2 className="w-4 h-4 text-[#1FA9A2] shrink-0 mt-0.5" aria-hidden />
                      <span>{oneLineText(b)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section className="space-y-8">
          <h2 className={`${sectionTitle} text-center`}>How it works for members</h2>
          <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {HOW.map((step, i) => (
              <li key={step} className="rounded-2xl border border-[#DFE7EF] bg-white p-5 shadow-xs flex flex-col items-center text-center gap-3">
                <span className="inline-flex w-8 h-8 items-center justify-center rounded-full bg-[#E7F3FF] text-[#1565C0] text-sm font-bold">{i + 1}</span>
                <span className="text-sm text-slate-700 leading-relaxed">{oneLineText(step)}</span>
              </li>
            ))}
          </ol>
        </section>

        {/* Trust + benefits */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className={card}>
            <h2 className="flex items-center gap-2 text-lg font-bold font-display text-[var(--lit-navy,#0B2545)] mb-4">
              <ShieldCheck className="w-5 h-5 text-[#1FA9A2]" aria-hidden /> Security &amp; privacy
            </h2>
            <ul className="space-y-3">
              {TRUST.map((t) => (
                <li key={t} className="flex items-start gap-3 text-sm text-slate-700 leading-relaxed">
                  <CheckCircle2 className="w-4 h-4 text-[#1FA9A2] shrink-0 mt-0.5" aria-hidden />
                  <span>{oneLineText(t)}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className={`${card} bg-[#F7F9FC]`}>
            <h2 className="flex items-center gap-2 text-lg font-bold font-display text-[var(--lit-navy,#0B2545)] mb-4">
              <Sparkles className="w-5 h-5 text-[#1565C0]" aria-hidden /> What the community gets
            </h2>
            <ul className="space-y-3">
              {BENEFITS.map((t) => (
                <li key={t} className="flex items-start gap-3 text-sm text-slate-700 leading-relaxed">
                  <CheckCircle2 className="w-4 h-4 text-[#1565C0] shrink-0 mt-0.5" aria-hidden />
                  <span>{oneLineText(t)}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* CTA */}
        <section className="rounded-3xl border border-[#DFE7EF] bg-white p-8 sm:p-10 text-center shadow-xs">
          <h2 className="text-xl sm:text-2xl font-bold font-display text-[var(--lit-navy,#0B2545)]">Need the same for your community or events?</h2>
          <p className="mt-2 text-sm text-[var(--lit-text-muted,#52677C)] max-w-xl mx-auto">
            We build membership, event, ticketing and payment platforms for communities, colleges and organisers. Book a ₹49
            consultation and we will send you a written quotation.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link href={`/book-consultation?topic=${encodeURIComponent("Community & events platform (like CSC Circle)")}`} className="lit-btn lit-btn-primary inline-flex justify-center w-full sm:w-auto">
              <CalendarCheck className="w-4 h-4" aria-hidden /> Book Consultation — ₹49
            </Link>
            <Link href="/contact" className="lit-btn lit-btn-secondary inline-flex justify-center w-full sm:w-auto">
              <Handshake className="w-4 h-4" aria-hidden /> Partner with LIT
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
