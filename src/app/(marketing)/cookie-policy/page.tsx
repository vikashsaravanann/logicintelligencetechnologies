import React from "react";
import type { Metadata } from "next";
import { PageShell } from "@/components/layout/page-shell";
import { BackButton } from "@/components/navigation/back-button";
import JsonLd from "@/components/seo/json-ld";
import { breadcrumb } from "@/lib/seo/schema";
import { COMPANY, LEGAL_LAST_UPDATED } from "@/config/company";
import { Cookie } from "lucide-react";

export const metadata: Metadata = {
  title: "Cookie Policy | Logic Intelligence Technologies",
  description:
    "How Logic Intelligence Technologies uses strictly necessary authentication cookies and privacy-first session storage.",
  alternates: { canonical: "/cookie-policy" },
};

const CATEGORIES = [
  {
    num: "01",
    title: "Strictly Necessary Authentication Tokens",
    body: "HTTP-only encrypted session cookies used solely for Supabase authentication, CSRF defense, and role-based portal access (/client, /staff, /admin, /engagement). These cannot be disabled while signed in.",
  },
  {
    num: "02",
    title: "Zero Third-Party Ad Trackers",
    body: "Logic Intelligence Technologies runs zero third-party advertising pixels, cross-site behavioral fingerprinting, or commercial data broker cookies.",
  },
  {
    num: "03",
    title: "Managing Browser Preferences",
    body: `You can clear or restrict cookies anytime in your browser settings. Questions may be directed to ${COMPANY.supportEmail}.`,
  },
];

export default function CookiePolicyPage() {
  return (
    <PageShell>
      <JsonLd
        data={breadcrumb([
          { name: "Home", path: "/" },
          { name: "Cookie Policy", path: "/cookie-policy" },
        ])}
      />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 sm:pt-36 pb-20 space-y-8">
        <BackButton fallbackHref="/" label="Back to Home" inline />
        <header className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E7F3FF] border border-[#1565C0]/20 text-[#1565C0] text-xs font-bold uppercase tracking-wider">
            <Cookie className="w-4 h-4" />
            <span>Zero Ad Trackers · Updated {LEGAL_LAST_UPDATED}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#121826] tracking-tight">
            Cookie Policy
          </h1>
          <p className="text-sm sm:text-base text-[#52677C] leading-relaxed">
            Transparent breakdown of essential session tokens and zero-tracker defaults across {COMPANY.legalName}.
          </p>
        </header>

        <div className="space-y-4">
          {CATEGORIES.map((c) => (
            <section key={c.num} className="rounded-2xl border border-[#DFE7EF] bg-white p-6 shadow-xs space-y-2">
              <h2 className="text-base font-bold text-[#121826]">{c.num}. {c.title}</h2>
              <p className="text-sm text-[#334155] leading-relaxed">{c.body}</p>
            </section>
          ))}
        </div>
      </div>
    </PageShell>
  );
}
