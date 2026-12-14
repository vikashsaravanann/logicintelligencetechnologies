import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Handshake, CalendarCheck } from "lucide-react";
import BackButton from "@/components/navigation/back-button";
import JsonLd from "@/components/seo/json-ld";
import { breadcrumb } from "@/lib/seo/schema";

export const metadata: Metadata = {
  title: "Partners | Logic Intelligence Technologies",
  description:
    "Organisations Logic Intelligence Technologies works with as a technology partner, including the Coimbatore Startup Community (CSC Circle).",
  alternates: { canonical: "/partners" },
};

const PARTNERS = [
  {
    slug: "csc-circle",
    name: "CSC Circle",
    org: "Coimbatore Startup Community",
    role: "Official Technology Partner",
    logo: "/images/logos/products/csc.webp",
    summary:
      "We designed, built and run CSC Circle: membership, the member directory, events, QR ticketing and Cashfree payments for Coimbatore's startup community.",
  },
];

export default function PartnersPage() {
  return (
    <main id="main-content" tabIndex={-1} className="min-h-screen bg-white text-[var(--lit-ink,#121826)] pt-28 sm:pt-36 pb-20 overflow-x-hidden">
      <JsonLd data={breadcrumb([{ name: "Home", path: "/" }, { name: "Partners", path: "/partners" }])} />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        <BackButton fallbackHref="/" label="Back to Home" inline />

        <header className="text-center max-w-3xl mx-auto flex flex-col items-center gap-4">
          <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#1565C0]">
            <span aria-hidden className="h-px w-6 bg-[#1565C0]/60" />
            Partners
          </span>
          <h1 className="text-3xl sm:text-5xl font-display font-extrabold text-[#121826] tracking-tight leading-[1.08]">Who we work with</h1>
          <p className="text-sm sm:text-base text-[var(--lit-text-muted,#52677C)] leading-relaxed">
            Logic Intelligence Technologies is the technology partner behind these organisations. We build their platforms, run
            them in production and support them over the long term.
          </p>
        </header>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-6 justify-items-center">
          {PARTNERS.map((p) => (
            <article key={p.slug} className="w-full max-w-md rounded-3xl border border-[#DFE7EF] bg-white p-8 shadow-xs flex flex-col items-center text-center hover:border-[#1565C0]/40 hover:-translate-y-1 transition-all duration-300 md:col-span-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.logo} alt={`${p.name} logo`} width={96} height={96} className="w-24 h-24 rounded-3xl object-cover border border-[#DFE7EF]" />
              <span className="mt-5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-[#E7F3FF] text-[#1565C0] border border-[#BFDBFE]">
                <Handshake className="w-3.5 h-3.5" aria-hidden /> {p.role}
              </span>
              <h2 className="mt-4 text-2xl font-bold font-display text-[var(--lit-navy,#0B2545)]">{p.name}</h2>
              <p className="text-sm font-semibold text-slate-600">{p.org}</p>
              <p className="mt-3 text-sm text-slate-600 leading-relaxed">{p.summary}</p>
              <Link href={`/partners/${p.slug}`} className="lit-btn lit-btn-primary mt-6 inline-flex justify-center w-full sm:w-auto">
                <span>View Partnership Details</span>
                <ArrowRight className="w-4 h-4" aria-hidden />
              </Link>
            </article>
          ))}
        </section>

        <section className="rounded-3xl border border-[#DFE7EF] bg-[#F7F9FC] p-8 text-center">
          <h2 className="text-xl sm:text-2xl font-bold font-display text-[var(--lit-navy,#0B2545)]">Want LIT as your technology partner?</h2>
          <p className="mt-2 text-sm text-[var(--lit-text-muted,#52677C)] max-w-xl mx-auto">
            Communities, colleges and companies can reach us through the free contact form. Choose &ldquo;Partnership&rdquo; or
            &ldquo;Technical Partner&rdquo; as the topic.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link href="/contact#general" className="lit-btn lit-btn-primary inline-flex justify-center w-full sm:w-auto">
              <Handshake className="w-4 h-4" aria-hidden /> Contact Us
            </Link>
            <Link href="/book-consultation" className="lit-btn lit-btn-secondary inline-flex justify-center w-full sm:w-auto">
              <CalendarCheck className="w-4 h-4" aria-hidden /> Book Consultation — ₹49
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
