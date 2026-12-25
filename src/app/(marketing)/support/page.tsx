import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  HelpCircle,
  Plus,
  ShieldCheck,
  Clock,
  MessageSquare,
  ArrowRight,
  Zap,
  CheckCircle2,
  LifeBuoy,
  FileText,
  Activity,
  AlertTriangle,
  Server,
  Lock,
} from "lucide-react";
import PageShell from "@/components/layout/page-shell";
import BackButton from "@/components/navigation/back-button";
import CTASection from "@/components/ui/cta-section";
import TicketLookupBar from "./components/TicketLookupBar";
import InlineTicketForm from "./InlineTicketForm";

export const metadata: Metadata = {
  title: "Support | Logic Intelligence Technologies",
  description:
    "Open a support ticket, follow its status and see how fast we answer. Monday to Saturday, 10:00 to 19:00 IST.",
  alternates: {
    canonical: "/support",
  },
  openGraph: {
    title: "Support | Logic Intelligence Technologies",
    description:
      "Open a support ticket, follow its status and see how fast we answer.",
    images: [
      {
        url: "/assets/og-banner.jpg",
        width: 1200,
        height: 630,
        alt: "Logic Intelligence Technologies support",
      },
    ],
  },
};

const SLA_TIERS = [
  { icon: Clock, title: "Project questions", timeframe: "Within 1 business day", badge: "All clients",
    description: "We answer messages about your project from Monday to Saturday, 10:00 to 19:00 IST.",
    accentColor: "bg-[#E7F3FF] text-[#1565C0] border-[#BBDEFB]", cardBorder: "border-[#BBDEFB]/80 hover:border-[#1565C0]/40" },
  { icon: ShieldCheck, title: "Security reports", timeframe: "Within 1 business day", badge: "Handled first",
    description: "Tell us at once if you find a weakness or think that an account was misused. We look at these messages before all others.",
    accentColor: "bg-[#E0F2F1] text-[#00796B] border-[#B2DFDB]", cardBorder: "border-[#B2DFDB]/80 hover:border-[#00796B]/40" },
  { icon: MessageSquare, title: "Maintenance plans", timeframe: "From 4 business hours", badge: "With a plan",
    description: "With a Maintenance & Care plan, the answer time depends on the level you choose. The table below shows all levels.",
    accentColor: "bg-[#EDE7F6] text-[#5E35B1] border-[#D1C4E9]", cardBorder: "border-[#D1C4E9]/80 hover:border-[#5E35B1]/40" },
];

const SEVERITY_MATRIX = [
  { severity: "Priority", impact: "Maintenance & Care plan, Priority level", sla: "4 business hours", coverage: "Mon to Sat, 10:00 to 19:00 IST", badge: "bg-rose-50 text-rose-700 border-rose-200" },
  { severity: "Growth", impact: "Maintenance & Care plan, Growth level", sla: "1 business day", coverage: "Mon to Sat, 10:00 to 19:00 IST", badge: "bg-amber-50 text-amber-700 border-amber-200" },
  { severity: "Essential", impact: "Maintenance & Care plan, Essential level", sla: "2 business days", coverage: "Mon to Sat, 10:00 to 19:00 IST", badge: "bg-blue-50 text-blue-700 border-blue-200" },
  { severity: "Without a plan", impact: "Questions about a running project or a product", sla: "1 business day", coverage: "Mon to Sat, 10:00 to 19:00 IST", badge: "bg-slate-100 text-slate-700 border-slate-200" },
];

const SUPPORT_FAQS = [
  { q: "How do I follow my ticket?", a: "After you send a ticket, you see its number. Save the link or enter the number in the search field above to see the status and our answers." },
  { q: "What if something breaks at night or on a holiday?", a: "Send a ticket or a WhatsApp message at any time. We look at it as soon as our working hours start. If you need faster answers, the Priority maintenance plan has the shortest answer time." },
  { q: "Who answers my ticket?", a: "The people who build our products and projects. We do not use an outside call centre." },
  { q: "What should I write in a ticket?", a: "Tell us what you did, what you expected and what happened instead. A link and a screenshot help. Please never send passwords or keys." },
];

export default function SupportHubPage() {

  return (
    <PageShell>

      <main
        id="main-content"
        tabIndex={-1}
        className="min-h-screen bg-white text-[var(--lit-ink,#121826)] selection:bg-[#E7F3FF] selection:text-[#1565C0] pt-28 sm:pt-36 pb-20 overflow-x-hidden"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Breadcrumbs / Back button */}
          <div className="mb-6">
            <BackButton fallbackHref="/" label="Home" inline />
          </div>

          {/* Hero Section (CSC Circle Centered-Dash Style) */}
          <div className="text-center max-w-3xl mx-auto mb-16 flex flex-col items-center gap-4">
            <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#1565C0]">
              <span aria-hidden className="h-px w-6 bg-[#1565C0]/60" />
              Support
            </span>

            <h1 className="text-3xl sm:text-5xl font-poppins font-extrabold tracking-tight text-[#121826] leading-[1.08]">
              How can we help you?
            </h1>

            <p className="text-sm sm:text-base text-[#52677C] leading-relaxed max-w-2xl">
              Open a ticket, follow its status, or see how fast we answer.
            </p>

            {/* CTA Buttons */}
            <div className="pt-2 flex flex-wrap items-center justify-center gap-4">
              <Link
                href="#open-ticket"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-[#121826] hover:bg-slate-800 text-white font-semibold text-xs uppercase tracking-wider transition-all shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>Submit Support Ticket</span>
              </Link>
              <Link
                href="/security"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-white border border-[#CBD5E1] hover:bg-slate-50 text-[#121826] font-semibold text-xs uppercase tracking-wider transition-all shadow-2xs"
              >
                <LifeBuoy className="w-4 h-4 text-[#1565C0]" />
                <span>Security</span>
              </Link>
            </div>

            {/* Quick Ticket Lookup Bar */}
            <div className="pt-4">
              <TicketLookupBar />
            </div>
          </div>

          {/* 3 SLA Tiers */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
            {SLA_TIERS.map((tier, idx) => {
              const Icon = tier.icon;
              return (
                <div
                  key={idx}
                  className={`rounded-3xl border bg-white p-7 sm:p-8 transition-all duration-300 shadow-sm ${tier.cardBorder}`}
                >
                  <div className="flex items-center justify-between mb-6">
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center border ${tier.accentColor}`}
                    >
                      <Icon className="w-6 h-6" />
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold border ${tier.accentColor}`}
                    >
                      {tier.badge}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold font-poppins text-[var(--lit-navy,#0B2545)] mb-1">
                    {tier.title}
                  </h3>
                  <p className="text-xs font-mono font-bold text-[#1565C0] uppercase tracking-wider mb-3">
                    {tier.timeframe}
                  </p>
                  <p className="text-sm text-[var(--lit-text-muted,#52677C)] leading-relaxed font-light">
                    {tier.description}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Incident Severity & SLA Response Matrix */}
          <div className="rounded-3xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-6 sm:p-10 mb-16 shadow-sm">
            <div className="max-w-2xl mb-8 space-y-2">
              <span className="text-xs font-mono font-semibold uppercase tracking-wider text-[#1565C0]">
                Answer times
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold font-poppins text-[var(--lit-navy,#0B2545)]">
                How fast we answer
              </h2>
              <p className="text-sm text-[var(--lit-text-muted,#52677C)] font-light leading-relaxed">
                These are the times until our first answer. How long a solution takes depends on the problem.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="stack-table w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-mono uppercase text-[11px] tracking-wider">
                    <th className="py-3 px-4 font-semibold">Level</th>
                    <th className="py-3 px-4 font-semibold">For whom</th>
                    <th className="py-3 px-4 font-semibold">First answer within</th>
                    <th className="py-3 px-4 font-semibold">Working hours</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {SEVERITY_MATRIX.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                      <td data-label="Level" className="py-4 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-md text-xs font-mono font-bold border ${row.badge}`}
                        >
                          {row.severity}
                        </span>
                      </td>
                      <td data-label="For whom" className="py-4 px-4 text-[var(--lit-text-muted,#52677C)] font-light max-w-md">
                        {row.impact}
                      </td>
                      <td data-label="First answer within" className="py-4 px-4 font-mono font-bold text-[var(--lit-navy,#0B2545)] lg:whitespace-nowrap">
                        {row.sla}
                      </td>
                      <td data-label="Working hours" className="py-4 px-4 text-slate-600 lg:whitespace-nowrap font-medium">
                        {row.coverage}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Quick Access Resource Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-16">
            <Link
              href="/support#open-ticket"
              className="p-5 rounded-2xl bg-white border border-[var(--lit-border-light,#DFE7EF)] hover:border-[#1565C0] transition-all shadow-2xs group space-y-2"
            >
              <div className="w-8 h-8 rounded-xl bg-[#E7F3FF] text-[#1565C0] flex items-center justify-center">
                <Plus className="w-4 h-4" />
              </div>
              <h4 className="text-sm font-bold text-[var(--lit-navy,#0B2545)] group-hover:text-[#1565C0] transition-colors flex items-center justify-between">
                <span>Submit Ticket</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
              </h4>
              <p className="text-xs text-[var(--lit-text-muted,#52677C)] font-light leading-relaxed">
                Tell us what happened.
              </p>
            </Link>

            <Link
              href="/support"
              className="p-5 rounded-2xl bg-white border border-[var(--lit-border-light,#DFE7EF)] hover:border-[#1565C0] transition-all shadow-2xs group space-y-2"
            >
              <div className="w-8 h-8 rounded-xl bg-[#EDE7F6] text-[#5E35B1] flex items-center justify-center">
                <LifeBuoy className="w-4 h-4" />
              </div>
              <h4 className="text-sm font-bold text-[var(--lit-navy,#0B2545)] group-hover:text-[#1565C0] transition-colors flex items-center justify-between">
                <span>Questions and answers</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
              </h4>
              <p className="text-xs text-[var(--lit-text-muted,#52677C)] font-light leading-relaxed">
                Answers to common questions.
              </p>
            </Link>

            <Link
              href="/docs/api"
              className="p-5 rounded-2xl bg-white border border-[var(--lit-border-light,#DFE7EF)] hover:border-[#1565C0] transition-all shadow-2xs group space-y-2"
            >
              <div className="w-8 h-8 rounded-xl bg-[#E0F2F1] text-[#00796B] flex items-center justify-center">
                <FileText className="w-4 h-4" />
              </div>
              <h4 className="text-sm font-bold text-[var(--lit-navy,#0B2545)] group-hover:text-[#1565C0] transition-colors flex items-center justify-between">
                <span>Developer Docs</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
              </h4>
              <p className="text-xs text-[var(--lit-text-muted,#52677C)] font-light leading-relaxed">
                Guides for the Logic API.
              </p>
            </Link>

            <Link
              href="/security"
              className="p-5 rounded-2xl bg-white border border-[var(--lit-border-light,#DFE7EF)] hover:border-[#1565C0] transition-all shadow-2xs group space-y-2"
            >
              <div className="w-8 h-8 rounded-xl bg-[#FFF8E1] text-[#B78103] flex items-center justify-center">
                <Activity className="w-4 h-4" />
              </div>
              <h4 className="text-sm font-bold text-[var(--lit-navy,#0B2545)] group-hover:text-[#1565C0] transition-colors flex items-center justify-between">
                <span>Security</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
              </h4>
              <p className="text-xs text-[var(--lit-text-muted,#52677C)] font-light leading-relaxed">
                How we protect your data.
              </p>
            </Link>
          </div>

          {/* Support FAQs */}
          <div className="rounded-3xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-8 sm:p-12 mb-16 shadow-sm">
            <h2 className="text-2xl font-bold font-poppins text-[var(--lit-navy,#0B2545)] mb-8">
              Frequently asked questions
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-sm">
              {SUPPORT_FAQS.map((faq, idx) => (
                <div key={idx} className="space-y-2">
                  <h3 className="font-bold text-[var(--lit-navy,#0B2545)] text-base">
                    {faq.q}
                  </h3>
                  <p className="text-sm text-[var(--lit-text-muted,#52677C)] leading-relaxed font-light">
                    {faq.a}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Inline Support Ticket Submission Section */}
        <section id="open-ticket" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 mb-16 scroll-mt-28">
          <InlineTicketForm />
        </section>

        {/* Canonical CTA Section */}
        <div className="mt-16">
          <CTASection
            title="Do you want regular care for your project?"
            subtitle="A maintenance plan includes updates, checks and faster answers."
            primaryCta={{
              label: "Submit Support Ticket",
              href: "#open-ticket",
            }}
            secondaryCta={{
              label: "See maintenance plans",
              href: "/maintenance/plans",
            }}
          />
        </div>
      </main>
    </PageShell>
  );
}
