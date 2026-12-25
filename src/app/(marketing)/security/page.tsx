import React from "react";
import { Metadata } from "next";
import Link from "next/link";
import { 
  ShieldCheck, 
  Lock, 
  Key, 
  Server, 
  FileCheck, 
  Mail, 
  CheckCircle2, 
  ArrowRight,
  ShieldAlert,
  EyeOff,
  Cpu,
  Layers,
  Terminal,
  Database,
  Network
} from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { BackButton } from "@/components/navigation/back-button";
import { COMPANY } from "@/config/company";
import { LegalContactCard } from "@/components/legal/LegalContactCard";
import { ProductLegalSection } from "@/components/legal/ProductLegalSection";
import CTASection from "@/components/ui/cta-section";

export const metadata: Metadata = {
  alternates: { canonical: "/security" },
  title: "Security & Trust Architecture | Logic Intelligence Technologies",
  description: "How Logic Intelligence Technologies protects your data: encryption, access control, AI training choices, and how to report a weakness.",
};

const SECURITY_METRICS = [
  { label: "Connections", value: "HTTPS (TLS)", detail: "Every page and every API call" },
  { label: "Data access", value: "Row-level security", detail: "Each account reads only its own records" },
  { label: "AI training", value: "Only if you agree", detail: "Off until you turn it on in the settings" },
  { label: "Payments", value: "Cashfree", detail: "We never see or store your card number" },
];

const SECURITY_PILLARS = [
  { icon: Lock, title: "Encryption", subtitle: "On the way and in storage", description: "Connections use HTTPS. The database and the file storage are encrypted by our hosting providers. Provider keys that you save in Logic Super Intelligence are encrypted again with AES-256-GCM." },
  { icon: EyeOff, title: "Your choice about AI training", subtitle: "Permission first", description: "We do not sell your chats, images or voice and do not give them to others for training. Our own models learn from your chats only if you turn this on, and you can turn it off at any time." },
  { icon: Key, title: "Access control", subtitle: "Only what is needed", description: "Accounts have roles, and the server checks every action. Database rules make sure that one account cannot read the records of another." },
  { icon: Server, title: "Protection against misuse", subtitle: "Limits and filters", description: "Forms, sign-in and APIs have limits for the number of requests. Automatic requests are filtered before they reach the application." },
  { icon: Cpu, title: "Careful changes", subtitle: "Tests before every release", description: "Automatic tests, checks for known weaknesses in software packages and a search for leaked keys run before a change goes live." },
  { icon: FileCheck, title: "Law and records", subtitle: "DPDP Act, 2023", description: "Our privacy policy lists what we store, why and for how long. We hold no security certificate such as ISO 27001 or SOC 2 at present, and we say so openly." },
];

const OPERATIONAL_PROTOCOLS = [
  { title: "Keys stay on the server", description: "Keys and passwords of our services are never part of the code that your browser loads." },
  { title: "Checks on the server", description: "Every administrator action and every private download is checked on the server, not only hidden in the page." },
  { title: "Separate records", description: "Database rules separate the records of each account, in addition to the checks in the application." },
  { title: "Limits for requests", description: "Forms, sign-in and APIs accept only a limited number of requests in a given time." },
  { title: "Signed links and documents", description: "Private downloads use links that expire. Agreements carry a SHA-256 fingerprint that you can check on our website." },
  { title: "Record of important actions", description: "Important administrator actions are written to an audit log with the time and the person." },
];

const ARCHITECTURE_LAYERS = [
  { layer: "01", name: "Entrance", icon: Network, items: ["HTTPS for every connection", "Filtering of automatic requests", "Limits for requests"] },
  { layer: "02", name: "Sign-in", icon: Key, items: ["Checked sessions and API keys", "Roles and permissions", "Confirmation codes by email"] },
  { layer: "03", name: "Application", icon: Cpu, items: ["Checked input", "Approval before actions that change data", "Signed payment messages"] },
  { layer: "04", name: "Storage", icon: Database, items: ["Row-level security", "Encrypted storage", "Private files with expiring links"] },
];

export default function SecurityPage() {
  return (
    <PageShell>

      <div className="bg-[var(--lit-cloud,#F7F9FC)] min-h-screen text-[var(--lit-ink,#121826)]">
        <div className="pt-28 sm:pt-32 pb-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Unified Back Navigation */}
          <BackButton fallbackHref="/" label="Home" inline className="mb-6" />

          {/* Hero Section (CSC Circle Centered-Dash Style) */}
          <div className="mt-4 mb-16 max-w-3xl mx-auto text-center flex flex-col items-center gap-4">
            <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.18em] uppercase text-[#1565C0]">
              <span aria-hidden className="h-px w-6 bg-[#1565C0]/60" />
              Security
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#121826] leading-[1.08]">
              How we protect your data
            </h1>
            <p className="text-sm sm:text-base text-[#52677C] leading-relaxed max-w-2xl">
              What we do to keep your data safe, what we do not claim, and how to tell us about a problem.
            </p>
          </div>

          {/* Quick Security Metrics Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-16">
            {SECURITY_METRICS.map((metric, idx) => (
              <div 
                key={idx} 
                className="bg-white rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] p-5 shadow-xs hover:border-[var(--lit-teal,#1FA9A2)]/40 transition-all"
              >
                <div className="text-xs font-mono font-medium text-[var(--lit-text-muted,#52677C)] uppercase tracking-wider mb-1">
                  {metric.label}
                </div>
                <div className="text-lg sm:text-xl font-bold text-[var(--lit-navy,#0B2545)] font-heading mb-1">
                  {metric.value}
                </div>
                <div className="text-xs text-[var(--lit-text-muted,#52677C)] leading-normal">
                  {metric.detail}
                </div>
              </div>
            ))}
          </div>

          {/* 6 Core Security Pillars Grid */}
          <div className="mb-20">
            <div className="max-w-2xl mb-8">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--lit-light-blue,#E7F3FF)] text-[var(--lit-blue,#1565C0)] text-xs font-semibold uppercase tracking-wider mb-2">
                The basics
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[var(--lit-navy,#0B2545)] font-heading">
                Six things we do
              </h2>
              <p className="text-sm text-[var(--lit-text-muted,#52677C)] mt-2">
                They apply to our website, our products and the systems we build.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {SECURITY_PILLARS.map((pillar, idx) => (
                <div
                  key={idx}
                  className="p-8 rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white shadow-xs hover:border-[var(--lit-teal,#1FA9A2)]/50 hover:shadow-md transition-all group flex flex-col justify-between"
                >
                  <div>
                    <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[var(--lit-light-blue,#E7F3FF)] text-[var(--lit-blue,#1565C0)] group-hover:bg-[var(--lit-teal,#1FA9A2)]/10 group-hover:text-[var(--lit-teal,#1FA9A2)] transition-colors mb-6">
                      <pillar.icon className="w-6 h-6" />
                    </div>
                    <h3 className="text-lg font-bold text-[var(--lit-navy,#0B2545)] font-heading tracking-tight mb-1">
                      {pillar.title}
                    </h3>
                    <p className="text-xs font-mono font-semibold text-[var(--lit-teal,#1FA9A2)] uppercase tracking-wider mb-3">
                      {pillar.subtitle}
                    </p>
                    <p className="text-sm text-[var(--lit-text-muted,#52677C)] leading-relaxed">
                      {pillar.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Step by step Pipeline Diagram */}
          <div className="mb-20">
            <div className="max-w-2xl mb-8">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--lit-soft-lilac,#EDE7F6)] text-[#6D28D9] text-xs font-semibold uppercase tracking-wider mb-2">
                Step by step
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[var(--lit-navy,#0B2545)] font-heading">
                Protection at every step
              </h2>
              <p className="text-sm text-[var(--lit-text-muted,#52677C)] mt-2">
                If one protection fails, the next one still works.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {ARCHITECTURE_LAYERS.map((layer) => (
                <div
                  key={layer.layer}
                  className="bg-white rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] p-6 shadow-xs flex flex-col justify-between hover:border-[var(--lit-teal,#1FA9A2)]/50 transition-all"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-xs font-mono font-bold text-[var(--lit-teal,#1FA9A2)] px-2.5 py-1 rounded-md bg-[var(--lit-teal,#1FA9A2)]/10">
                        Tier {layer.layer}
                      </span>
                      <layer.icon className="w-5 h-5 text-[var(--lit-text-muted,#52677C)]" />
                    </div>
                    <h3 className="text-base font-bold text-[var(--lit-navy,#0B2545)] font-heading mb-4">
                      {layer.name}
                    </h3>
                    <ul className="space-y-2.5">
                      {layer.items.map((item, i) => (
                        <li key={i} className="flex items-start gap-2 text-xs text-[var(--lit-text-muted,#52677C)] leading-relaxed">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[var(--lit-teal,#1FA9A2)] shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Everyday Defensive Posture & Operational Controls */}
          <div className="mb-20 rounded-3xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-8 sm:p-12 shadow-sm">
            <div className="max-w-2xl mb-10">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--lit-light-gold,#FFF4D9)] text-[#B45309] text-xs font-semibold uppercase tracking-wider mb-2">
                Daily work
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[var(--lit-navy,#0B2545)] font-heading">
                What we do every day
              </h2>
              <p className="text-sm text-[var(--lit-text-muted,#52677C)] mt-2">
                These rules apply to every change and every request.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {OPERATIONAL_PROTOCOLS.map((protocol, i) => (
                <div key={i} className="flex items-start gap-4 p-4 rounded-xl bg-[var(--lit-cloud,#F7F9FC)] border border-[var(--lit-border-light,#DFE7EF)]/60">
                  <div className="w-8 h-8 rounded-lg bg-[var(--lit-teal,#1FA9A2)]/10 text-[var(--lit-teal,#1FA9A2)] flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-[var(--lit-navy,#0B2545)] font-heading mb-1">
                      {protocol.title}
                    </h4>
                    <p className="text-xs text-[var(--lit-text-muted,#52677C)] leading-relaxed">
                      {protocol.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* How we contact you (anti-phishing) */}
          <div className="rounded-3xl border border-[#DFE7EF] bg-white p-8 sm:p-12 shadow-sm mb-20">
            <h2 className="text-2xl sm:text-3xl font-bold font-heading text-[var(--lit-navy,#0B2545)] tracking-tight text-center mb-3">
              How We Will (and Will Not) Contact You
            </h2>
            <p className="text-sm text-[var(--lit-text-muted,#52677C)] leading-relaxed text-center max-w-2xl mx-auto mb-8">
              Fraudsters sometimes pretend to be software companies. Use this list to check that a message really comes from us.
            </p>
            <div className="grid gap-6 md:grid-cols-2">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-6">
                <h3 className="text-sm font-bold uppercase tracking-wider text-emerald-800 mb-3">We will</h3>
                <ul className="space-y-2 text-sm text-[var(--lit-ink,#121826)] leading-relaxed list-disc pl-5">
                  <li>Email you only from addresses ending in <strong>@logicintelligencetechnologies.in</strong>.</li>
                  <li>Call or WhatsApp you only from <strong>{COMPANY.phone}</strong>.</li>
                  <li>Send payment links that open encrypted online checkout directly from our website, <strong>logicintelligencetechnologies.in</strong>.</li>
                  <li>Send agreements you can verify at <strong>/verify</strong> using their SHA-256 fingerprint.</li>
                </ul>
              </div>
              <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-6">
                <h3 className="text-sm font-bold uppercase tracking-wider text-rose-800 mb-3">We will never</h3>
                <ul className="space-y-2 text-sm text-[var(--lit-ink,#121826)] leading-relaxed list-disc pl-5">
                  <li>Ask for your password, OTP, card number, CVV or UPI PIN.</li>
                  <li>Ask you to pay into a personal bank account or UPI ID.</li>
                  <li>Offer &quot;free&quot; trials or prizes in exchange for payment details.</li>
                  <li>Ask you to install remote-access apps to &quot;fix&quot; a payment.</li>
                </ul>
              </div>
            </div>
            <p className="mt-6 text-center text-xs text-[var(--lit-text-muted,#52677C)]">
              Unsure about a message? Forward it to{" "}
              <a href={`mailto:${COMPANY.email}`} className="font-semibold text-[var(--lit-blue,#1565C0)] hover:underline">{COMPANY.email}</a>{" "}
              before you act on it.
            </p>
          </div>

          {/* Have you found a weakness? Section */}
          <div className="rounded-3xl border border-[var(--lit-teal,#1FA9A2)]/30 bg-[var(--lit-light-blue,#E7F3FF)]/40 p-8 sm:p-12 shadow-sm flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8 mb-20">
            <div className="space-y-4 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[var(--lit-teal,#1FA9A2)]/30 bg-white text-[var(--lit-teal,#1FA9A2)] text-xs font-semibold uppercase tracking-wider">
                <ShieldAlert className="w-3.5 h-3.5" />
                Report a problem
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold font-heading text-[var(--lit-navy,#0B2545)] tracking-tight">
                Have you found a weakness?
              </h2>
              <p className="text-sm text-[var(--lit-text-muted,#52677C)] leading-relaxed">
                Please tell us directly and privately. We look at security reports before all other messages and answer within one business day.
              </p>
              <div className="text-xs text-[var(--lit-text-muted,#52677C)] font-mono">
                Direct security inbox:{" "}
                <a 
                  href={`mailto:${COMPANY.adminEmail}`}
                  className="text-[var(--lit-blue,#1565C0)] font-bold hover:underline"
                >
                  {COMPANY.adminEmail}
                </a>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 shrink-0 w-full lg:w-auto">
              <a
                href={`mailto:${COMPANY.adminEmail}?subject=Security%20Vulnerability%20Report`}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[var(--lit-navy,#0B2545)] text-white hover:bg-[var(--lit-teal,#1FA9A2)] font-semibold text-xs uppercase tracking-wider shadow-sm transition-all"
              >
                <Mail className="w-4 h-4" />
                Report Security Issue
              </a>
              <Link
                href="/architecture"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-white text-[var(--lit-navy,#0B2545)] hover:border-[var(--lit-teal,#1FA9A2)] hover:text-[var(--lit-teal,#1FA9A2)] font-semibold text-xs uppercase tracking-wider transition-all shadow-xs"
              >
                Architecture
                <ArrowRight className="w-4 h-4 text-[var(--lit-teal,#1FA9A2)]" />
              </Link>
            </div>
          </div>

          <ProductLegalSection
            title="Product security: Groundline, Logic Voice and Logic Super Intelligence"
            items={[
              { product: "Groundline", href: "/groundline", text: <>Images are checked for type and size in the browser and again on the server, requests are rate-limited, and model-provider keys never reach the browser. Treat every result as information to verify.</> },
              { product: "Logic Voice", href: "/logicvoice", text: <>Row-level security on every account, human approval for actions that change data, an emergency stop and an action log. See <Link href="/logicvoice/security" className="font-semibold text-[#1565C0] hover:underline">Logic Voice security</Link>.</> },
              { product: "Logic Super Intelligence", href: "/logic/new", text: <>Conversations are protected by row-level security so only you can read them. Your own provider keys are encrypted with AES-256-GCM on the server, only the last four characters are ever shown, and keys are never sent back to the browser.</> },
            ]}
          />
          <LegalContactCard />

          {/* Canonical CTA Section */}
          <CTASection
            title="Do you have a question about security?"
            subtitle="Write to us. We answer questions about data protection for your project."
            primaryCta={{
              label: "Contact Us",
              href: "/contact",
            }}
            secondaryCta={{
              label: "Architecture",
              href: "/architecture",
            }}
          />

        </div>
      </div>
    </PageShell>
  );
}
