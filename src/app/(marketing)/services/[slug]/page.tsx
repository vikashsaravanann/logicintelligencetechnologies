import { Metadata } from "next";
import BackToHome from "@/components/ui/back-to-home";
import JsonLd from "@/components/seo/json-ld";
import { breadcrumb, faqPage, ORG_ID, SITE } from "@/lib/seo/schema";
import { notFound } from "next/navigation";
import Link from "next/link";
import { servicesData, getServiceVisual } from "@/data/servicesData";
import {
  CheckCircle2,
  Layers,
  Cpu,
  ShieldCheck,
  Zap,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import ServiceHeroConsole from "@/components/services/service-hero-console";
import ProcessTimeline from "@/components/ui/process-timeline";
import FAQAccordion from "@/components/ui/faq-accordion";
import CTASection from "@/components/ui/cta-section";

// Alias resolution map to handle canonical routes from audit
const SLUG_ALIASES: Record<string, string> = {
  "web-development": "full-stack-development",
  "ai-development": "software-development",
  "business-automation": "crm-software",
  "custom-software": "software-development",
  "cloud-solutions": "cloud-deployment",
};

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const canonicalSlug = SLUG_ALIASES[slug] || slug;
  const service = servicesData.find((s) => s.slug === canonicalSlug);

  if (!service) {
    return { title: "Service Not Found | Logic Intelligence Technologies" };
  }

  const ogUrl = "/assets/og-banner.jpg";

  return {
    title: `${service.title} | Enterprise Engineering | Logic Intelligence Technologies`,
    description: service.description.slice(0, 145).trimEnd(),
    alternates: {
      canonical: `/services/${slug}`,
    },
    openGraph: {
      title: service.title,
      description: service.subtitle,
      images: [{ url: ogUrl, width: 1200, height: 630, alt: service.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: service.title,
      description: service.subtitle,
      images: [ogUrl],
    },
  };
}

export default async function ServiceDetailPage({ params }: Props) {
  const { slug } = await params;
  const canonicalSlug = SLUG_ALIASES[slug] || slug;
  const service = servicesData.find((s) => s.slug === canonicalSlug);

  if (!service) {
    notFound();
  }

  const serviceVisualSrc = getServiceVisual(canonicalSlug);
  const serviceFaqs =
    service.faqs && service.faqs.length > 0
      ? service.faqs
      : [
          {
            q: `What does ${service.title} at Logic Intelligence Technologies include?`,
            a: service.description,
          },
          {
            q: `How can I start a ${service.title} project with Logic Intelligence Technologies?`,
            a: "Book a consultation at https://www.logicintelligencetechnologies.in/book-consultation or contact us on WhatsApp at +91 7550067712.",
          },
        ];

  const serviceJsonLd = [
    breadcrumb([
      { name: "Home", path: "/" },
      { name: "Services", path: "/services" },
      { name: service.title, path: `/services/${slug}` },
    ]),
    {
      "@type": "Service",
      name: service.title,
      serviceType: service.title,
      description: service.description,
      url: `${SITE}/services/${canonicalSlug}`,
      provider: { "@id": ORG_ID },
      areaServed: ["Coimbatore", "Tamil Nadu", "India", "Global"],
    },
    faqPage(`${SITE}/services/${canonicalSlug}`, serviceFaqs),
  ];

  return (
    <div className="min-h-screen bg-white text-[var(--lit-ink,#121826)] selection:bg-[#E7F3FF] selection:text-[#1565C0] pt-28 pb-20">
      <JsonLd data={serviceJsonLd} />
      <BackToHome href="/services" label="Back to Services" />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Hero Architecture Animation Console */}
        <ServiceHeroConsole
          title={service.title}
          slug={canonicalSlug}
          subtitle={service.subtitle}
        />

        {/* Hero Description & Strategic Overview */}
        <div className="mb-14 sm:mb-16 border-b border-[#DFE7EF] pb-12 text-center flex flex-col items-center">
          <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.18em] uppercase text-[#1565C0] mb-4">
            <span aria-hidden className="h-px w-6 bg-[#1565C0]/60" />
            {service.subtitle}
          </span>

          <h1 className="text-3xl sm:text-5xl font-display font-extrabold text-[#121826] tracking-tight mb-5 leading-[1.08]">
            {service.title}
          </h1>

          <p className="text-sm sm:text-base text-[#52677C] max-w-3xl leading-relaxed whitespace-pre-line mb-8">
            {service.description}
          </p>

          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/book-consultation"
              className="px-6 sm:px-8 py-3.5 rounded-xl bg-[var(--lit-navy,#0B2545)] text-white font-semibold text-sm hover:bg-[#133966] transition-all flex items-center gap-2 group shadow-xs"
            >
              <span>Book Consultation</span>
              <ArrowRight className="w-4 h-4 text-[#45D9D2] transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              href="/book-consultation"
              className="px-6 sm:px-7 py-3.5 rounded-xl border border-[#DFE7EF] bg-white text-[var(--lit-navy,#0B2545)] font-semibold text-sm hover:bg-[#F7F9FC] transition-all shadow-2xs"
            >
              Book Consultation
            </Link>
          </div>
        </div>

        {/* What We Build & Tech Stack Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 mb-16">
          {/* Deliverables / What We Build */}
          <div className="lg:col-span-7 rounded-2xl border border-[#DFE7EF] bg-white p-6 sm:p-8 shadow-xs">
            <h2 className="text-lg sm:text-xl font-bold font-display text-[var(--lit-navy,#0B2545)] mb-6 uppercase tracking-wider flex items-center gap-2">
              <Layers className="w-5 h-5 text-[#1FA9A2]" />
              <span>Scope &amp; Core Deliverables</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {service.whatWeBuild?.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F7F9FC] border border-[#DFE7EF] text-xs sm:text-sm text-[var(--lit-ink,#121826)] font-medium"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#1FA9A2] shrink-0 mt-0.5" />
                  <span className="leading-snug">{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Tech Stack */}
          <div className="lg:col-span-5 rounded-2xl border border-[#DFE7EF] bg-white p-6 sm:p-8 shadow-xs flex flex-col justify-between">
            <div>
              <h2 className="text-lg sm:text-xl font-bold font-display text-[var(--lit-navy,#0B2545)] mb-6 uppercase tracking-wider flex items-center gap-2">
                <Cpu className="w-5 h-5 text-[#1FA9A2]" />
                <span>Production Stack</span>
              </h2>
              {service.techStack && Object.keys(service.techStack).length > 0 ? (
                <div className="space-y-4">
                  {Object.entries(service.techStack).map(([category, techs]) => (
                    <div key={category}>
                      <p className="text-[11px] font-mono font-bold text-[var(--lit-blue,#1565C0)] uppercase tracking-widest mb-2">
                        {category}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {(techs as string[]).map((t) => (
                          <span
                            key={t}
                            className="px-2.5 py-1 rounded-lg bg-[#F7F9FC] border border-[#DFE7EF] text-xs font-medium text-[var(--lit-ink,#121826)]"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[var(--lit-text-muted,#52677C)]">
                  Customized per enterprise requirement: Next.js App Router, TypeScript, Python FastAPI, PostgreSQL, Supabase, and AWS.
                </p>
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-[#DFE7EF] flex items-center gap-2 text-xs text-[var(--lit-text-muted,#52677C)] font-medium">
              <ShieldCheck className="w-4 h-4 text-[#1FA9A2]" />
              <span>Full source code ownership on project completion</span>
            </div>
          </div>
        </div>

        {/* Engineering Process */}
        {service.process && service.process.length > 0 && (
          <div className="mb-16">
            <ProcessTimeline
              steps={service.process}
              title="Structured Engineering Process"
              subtitle="Deterministic milestones, code reviews, and measurable deliveries."
            />
          </div>
        )}

        {/* Pricing Tiers & Why Us */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 mb-16">
          {service.pricing && service.pricing.length > 0 && (
            <div className="lg:col-span-6 rounded-2xl border border-[#DFE7EF] bg-white p-6 sm:p-8 shadow-xs">
              <h3 className="text-lg sm:text-xl font-bold font-display text-[var(--lit-navy,#0B2545)] mb-6 uppercase tracking-wider flex items-center gap-2">
                <Zap className="w-5 h-5 text-[#1565C0]" />
                <span>Published Investment Tiers</span>
              </h3>
              <div className="space-y-3">
                {service.pricing.map((p, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-4 rounded-xl bg-[#F7F9FC] border border-[#DFE7EF]"
                  >
                    <span className="font-semibold text-sm text-[var(--lit-navy,#0B2545)]">
                      {p.tier}
                    </span>
                    <span className="text-[var(--lit-blue,#1565C0)] font-mono font-bold text-sm">
                      {p.price}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {service.whyUs && service.whyUs.length > 0 && (
            <div className="lg:col-span-6 rounded-2xl border border-[#DFE7EF] bg-white p-6 sm:p-8 shadow-xs">
              <h3 className="text-lg sm:text-xl font-bold font-display text-[var(--lit-navy,#0B2545)] mb-6 uppercase tracking-wider flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#1FA9A2]" />
                <span>The LIT Engineering Advantage</span>
              </h3>
              <div className="space-y-3">
                {service.whyUs.map((w, idx) => (
                  <div key={idx} className="p-4 rounded-xl bg-[#F7F9FC] border border-[#DFE7EF]">
                    <h4 className="text-sm font-bold font-display text-[var(--lit-navy,#0B2545)] mb-1">
                      {w.title}
                    </h4>
                    <p className="text-xs text-[var(--lit-text-muted,#52677C)] leading-relaxed">
                      {w.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* FAQs */}
        {service.faqs && service.faqs.length > 0 && (
          <div className="mb-16">
            <FAQAccordion
              items={service.faqs}
              title="Technical FAQs & Specifications"
              subtitle="Frequently addressed questions about IP ownership, hosting architecture, and SLA guarantees."
            />
          </div>
        )}

        {/* Bottom Conversion CTA */}
        <CTASection
          title="Ready to Build Your System?"
          subtitle="Connect directly with our engineering team in Coimbatore for an architectural roadmap and working prototype."
          primaryCta={{ label: "Book Consultation", href: "/book-consultation" }}
          secondaryCta={{ label: "Book Consultation", href: "/book-consultation" }}
        />
      </div>
    </div>
  );
}
