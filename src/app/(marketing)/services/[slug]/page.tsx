import { Metadata } from "next";
import BackToHome from "@/components/ui/back-to-home";
import JsonLd from "@/components/seo/json-ld";
import { breadcrumb, faqPage, ORG_ID, SITE } from "@/lib/seo/schema";
import { notFound } from "next/navigation";
import { servicesData } from "@/data/servicesData";
import { CheckCircle2, Cpu, Layers, ShieldCheck } from "lucide-react";
import ProcessTimeline from "@/components/ui/process-timeline";
import FAQAccordion from "@/components/ui/faq-accordion";
import CTASection from "@/components/ui/cta-section";
import SpecSheetView from "@/components/specs/spec-sheet-view";
import LitReelRail from "@/components/media/lit-reel-rail";
import { SERVICE_REELS } from "@/config/videos";
import { getServicePlan } from "@/config/catalog";
import { getSpecSheet } from "@/data/specSheets";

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

// What we use and what the client owns, for services without a detailed stack in servicesData.
const FALLBACK_TECH: Record<string, string> = {
  "logo-branding": "Figma and Adobe Illustrator. Files delivered as SVG, PNG and PDF.",
  "web-designing": "Figma for page designs, handed over ready for development.",
  "seo-optimization": "Google Search Console, Google Analytics and PageSpeed Insights.",
  "web-deployment": "Vercel or your hosting provider, Cloudflare DNS and SSL certificates.",
  "cloud-deployment": "Vercel, Render or AWS, with GitHub Actions for automatic deployments.",
  "api-development": "Node.js or Python (FastAPI), PostgreSQL, and OpenAPI documentation.",
  default: "Next.js, TypeScript, PostgreSQL and Supabase, chosen to fit your project.",
};

const OWNERSHIP: Record<string, string> = {
  "logo-branding": "You own the final logo and all design files",
  "web-designing": "You own all design files after final payment",
  "ui-ux-design": "You own all design files after final payment",
  "seo-optimization": "Reports, content and account access stay yours",
  "web-deployment": "Domain, hosting and accounts are set up in your name",
  "cloud-deployment": "Cloud accounts and settings are set up in your name",
  default: "You own the full source code after final payment",
};

export default async function ServiceDetailPage({ params }: Props) {
  const { slug } = await params;
  const canonicalSlug = SLUG_ALIASES[slug] || slug;
  const service = servicesData.find((s) => s.slug === canonicalSlug);

  if (!service) {
    notFound();
  }
  const plan = getServicePlan(service.slug);
  const sheet = getSpecSheet(service.slug);
  if (!plan || !sheet) notFound();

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

  const card = "rounded-3xl border border-[var(--lit-border-light,#DFE7EF)] bg-white shadow-sm";

  return (
    <div className="min-h-screen bg-white text-[var(--lit-ink,#121826)] selection:bg-[#E7F3FF] selection:text-[#1565C0] pt-28 pb-20 overflow-x-hidden">
      <JsonLd data={serviceJsonLd} />
      <BackToHome href="/services" label="Back to Services" />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <span id="specs" className="block scroll-mt-28" aria-hidden />
        <SpecSheetView eyebrow="Service Specifications" title={service.title} subtitle={service.subtitle} plan={plan} sheet={sheet}>
          {/* About this service */}
          <section className="py-8 max-w-4xl mx-auto">
            <div className={`${card} p-6 sm:p-10`}>
              <h2 className="text-2xl font-bold font-poppins text-[var(--lit-navy,#0B2545)] tracking-tight text-center mb-6">
                About This Service
              </h2>
              <div className="space-y-4">
                {service.description.split("\n\n").map((paragraph, i) => (
                  <p key={i} className="text-base text-slate-700 leading-relaxed">
                    {paragraph}
                  </p>
                ))}
              </div>
            </div>
          </section>

          {/* What we can build + technology */}
          <section className="py-6 max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6">
            {service.whatWeBuild && service.whatWeBuild.length > 0 ? (
              <div className={`${card} p-6 sm:p-8`}>
                <h2 className="flex items-center gap-2 text-lg font-bold font-poppins text-[var(--lit-navy,#0B2545)] mb-5">
                  <Layers className="w-5 h-5 text-[#1FA9A2]" aria-hidden />
                  What We Can Build
                </h2>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {service.whatWeBuild.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F7F9FC] border border-[#DFE7EF] text-sm text-[var(--lit-ink,#121826)]">
                      <CheckCircle2 className="w-4 h-4 text-[#1FA9A2] shrink-0 mt-0.5" aria-hidden />
                      <span className="leading-snug">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div className={`${card} p-6 sm:p-8 flex flex-col`}>
              <h2 className="flex items-center gap-2 text-lg font-bold font-poppins text-[var(--lit-navy,#0B2545)] mb-5">
                <Cpu className="w-5 h-5 text-[#1FA9A2]" aria-hidden />
                Technology We Use
              </h2>
              {service.techStack && Object.keys(service.techStack).length > 0 ? (
                <div className="space-y-4">
                  {Object.entries(service.techStack).map(([category, techs]) => (
                    <div key={category}>
                      <p className="text-[11px] font-mono font-bold text-[#1565C0] uppercase tracking-widest mb-2">{category}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {(techs as string[]).map((t) => (
                          <span key={t} className="px-2.5 py-1 rounded-lg bg-[#F7F9FC] border border-[#DFE7EF] text-xs font-medium text-[var(--lit-ink,#121826)]">
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-600">{FALLBACK_TECH[canonicalSlug] ?? FALLBACK_TECH.default}</p>
              )}
              <p className="mt-auto pt-5 border-t border-[#DFE7EF] flex items-center gap-2 text-xs text-slate-600 font-medium">
                <ShieldCheck className="w-4 h-4 text-[#1FA9A2]" aria-hidden />
                {OWNERSHIP[canonicalSlug] ?? OWNERSHIP.default}
              </p>
            </div>
          </section>

          {service.process && service.process.length > 0 ? (
            <section className="py-8 max-w-5xl mx-auto">
              <ProcessTimeline steps={service.process} title="How We Work" subtitle="Clear milestones, reviewed with you at every step." />
            </section>
          ) : null}

          {service.whyUs && service.whyUs.length > 0 ? (
            <section className="py-8 max-w-5xl mx-auto">
              <h2 className="text-2xl font-bold font-poppins text-[var(--lit-navy,#0B2545)] tracking-tight text-center mb-8">
                Why Logic Intelligence Technologies
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {service.whyUs.map((w) => (
                  <div key={w.title} className={`${card} p-6`}>
                    <h3 className="text-base font-bold font-poppins text-[var(--lit-navy,#0B2545)] mb-1.5">{w.title}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{w.desc}</p>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {SERVICE_REELS[service.slug] ? (
            <section className="py-8">
              <LitReelRail title="Watch: how this works" ids={SERVICE_REELS[service.slug]} />
            </section>
          ) : null}

          <section className="py-8 max-w-4xl mx-auto">
            <FAQAccordion items={serviceFaqs} title="Frequently Asked Questions" subtitle={`Common questions about ${service.title}.`} />
          </section>
        </SpecSheetView>

        <div className="mt-12">
          <CTASection
            title="Ready to Build With Us?"
            subtitle="Pay the starting plan online if it fits, or book a ₹49 consultation and we will send an itemised quotation."
            primaryCta={{ label: "Book Consultation — ₹49", href: `/book-consultation?topic=${encodeURIComponent(service.title)}` }}
            secondaryCta={{ label: "See All Prices", href: "/pricing#services" }}
          />
        </div>
      </div>
    </div>
  );
}
