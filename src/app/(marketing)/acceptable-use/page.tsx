import type { Metadata } from "next";
import PageShell from "@/components/layout/page-shell";
import BackButton from "@/components/navigation/back-button";
import { COMPANY } from "@/config/company";
import { ShieldAlert } from "lucide-react";

export const metadata: Metadata = {
  title: "Acceptable Use Policy | Logic Intelligence Technologies",
  description:
    "Acceptable use rules governing AI agents, chatbots, voice biometrics, and web platforms built or hosted by Logic Intelligence Technologies.",
  alternates: { canonical: "/acceptable-use" },
};

const RULES = [
  {
    num: "01",
    title: "Prohibited AI & Chatbot Conduct",
    body: "You may not deploy Logic Intelligence Technologies websites, Logic Voice, or omnichannel chatbots (WhatsApp, Instagram, Messenger, Discord, Telegram) to distribute spam, conduct unauthorized bulk messaging, impersonate individuals via synthetic voice/deepfakes, or harass recipients.",
  },
  {
    num: "02",
    title: "Lawful Data & Consent Requirements",
    body: "Clients collecting personal, biometric, or healthcare information through custom platforms must maintain explicit user consent notices compliant with the Digital Personal Data Protection (DPDP) Act, 2023 and channel policies (Meta Business / WhatsApp Commerce Policy).",
  },
  {
    num: "03",
    title: "Security & Anti-Extraction Restrictions",
    body: "Attempting prompt injection, model weight extraction, unauthorized vulnerability scanning, DDoS attacks, or bypassing Row-Level Security (RLS) boundaries on any LIT-operated service is strictly prohibited.",
  },
  {
    num: "04",
    title: "Enforcement & Reporting",
    body: `Violations may result in immediate API key revocation or service suspension. Report suspected abuse or security vulnerabilities to ${COMPANY.supportEmail}.`,
  },
];

export default function AcceptableUsePolicyPage() {
  return (
    <PageShell>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 sm:pt-36 pb-20 space-y-8">
        <BackButton fallbackHref="/" label="Back to Home" inline />

        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E7F3FF] border border-[#1565C0]/20 text-[#1565C0] text-xs font-bold uppercase tracking-wider">
            <ShieldAlert className="w-4 h-4" />
            <span>Platform &amp; AI Guardrails</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#121826] tracking-tight">
            Acceptable Use Policy
          </h1>
          <p className="text-sm sm:text-base text-[#52677C] leading-relaxed">
            Mandatory operational guardrails for all websites, AI SaaS products, voice platforms, and omnichannel messaging bots engineered by {COMPANY.legalName}.
          </p>
        </div>

        <div className="space-y-4">
          {RULES.map((r) => (
            <section
              key={r.num}
              className="rounded-2xl border border-[#DFE7EF] bg-white p-6 shadow-xs space-y-2"
            >
              <h2 className="text-base font-bold text-[#121826]">
                {r.num}. {r.title}
              </h2>
              <p className="text-sm text-[#334155] leading-relaxed">{r.body}</p>
            </section>
          ))}
        </div>
      </div>
    </PageShell>
  );
}
