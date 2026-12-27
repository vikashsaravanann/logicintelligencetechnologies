import { QuickAnswer } from "@/components/seo/quick-answer";
import { QUICK_ANSWERS } from "@/lib/seo/quick-answers";
import { GST_REGISTERED } from "@/config/tax";
import { Metadata } from "next";
import Link from "next/link";
import BackToHome from "@/components/ui/back-to-home";
import JsonLd from "@/components/seo/json-ld";
import { itemListNode } from "@/lib/seo/schema";
import { servicesData } from "@/data/servicesData";
import {
  LucideIcon,
  ArrowRight,
  CheckCircle2,
  Layers,
  Cpu,
  Code,
  Hotel,
  Plane,
  Terminal,
  Gamepad,
  ShoppingCart,
  Smartphone,
  Search,
  Palette,
  Brush,
  Layout,
  UploadCloud,
  Building,
  Users,
  GraduationCap,
  Receipt,
  CodeSquare,
  Cloud,
  Bot,
} from "lucide-react";
import ServiceCardAnimation from "@/components/services/service-card-animation";
import CTASection from "@/components/ui/cta-section";
import { RepairBanner } from "@/components/repair/repair-banner";
import LitFilm from "@/components/media/lit-film";
import LitReelRail from "@/components/media/lit-reel-rail";
import { SERVICE_COUNT, formatPaise, getServicePlan } from "@/config/catalog";
import { oneLineText } from "@/lib/brand-name";

export const metadata: Metadata = {
  alternates: { canonical: "/services" },
  title: "Enterprise Engineering & AI | Logic Intelligence Technologies",
  description:
    "Comprehensive software engineering services: Full-Stack Web Development, Autonomous AI, Cloud Systems, Custom ERP, and Real-Time Systems.",
  openGraph: {
    title: "Enterprise Technology Services | Logic Intelligence Technologies",
    description:
      "Custom web development, AI solutions, e-commerce, and enterprise software engineered for production scale.",
    images: [
      {
        url: "/og/services.jpg",
        width: 1200,
        height: 630,
        alt: "LIT Services",
      },
    ],
  },
};

const iconMap: Record<string, LucideIcon> = {
  Code,
  Hotel,
  Plane,
  Terminal,
  Gamepad,
  ShoppingCart,
  Smartphone,
  Search,
  Palette,
  Brush,
  Layout,
  UploadCloud,
  Building,
  Users,
  GraduationCap,
  Receipt,
  CodeSquare,
  Cloud,
  Layers,
  Bot,
};

const SERVICE_TAGS: Record<string, string> = {
  "full-stack-development": "Core Architecture",
  "custom-saas-development": "Multi-Tenant SaaS",
  "ai-agents-automation": "Omnichannel AI",
  "hotel-website": "Hospitality & Bookings",
  "travel-agency-website": "Tourism & Portals",
  "ecommerce-website": "Commerce & Payments",
  "software-development": "Custom Platforms",
  "game-development": "Interactive & WebGL",
  "mobile-app-development": "Cross-Platform",
  "seo-optimization": "Search Performance",
  "ui-ux-design": "Design Systems",
  "logo-branding": "Brand Identity",
  "web-designing": "Responsive Interfaces",
  "web-deployment": "Production Hosting",
  "business-website": "Enterprise Presence",
  "crm-software": "Workforce & Operations",
  "school-management-software": "Campus ERP",
  "billing-software": "Invoicing & GST",
  "api-development": "Microservices & Integrations",
  "cloud-deployment": "DevOps & Reliability",
};

export default function ServicesPage() {
  return (
    <div className="min-h-screen bg-white text-[var(--lit-ink,#121826)] selection:bg-[#E7F3FF] selection:text-[#1565C0]">
      <JsonLd
        data={[
          itemListNode(
            "Logic Intelligence Technologies Engineering Services",
            servicesData.map((s) => ({ name: s.title, path: `/services/${s.slug}` }))
          ),
        ]}
      />
      <BackToHome href="/" label="Back to Home" />

      {/* Hero Section (CSC Circle Centered-Dash Style) */}
      <section className="relative pt-28 sm:pt-36 pb-16 sm:pb-20 px-6 lg:px-8 overflow-hidden bg-white border-b border-[#DFE7EF]">
        <div className="max-w-4xl mx-auto text-center flex flex-col items-center gap-4">
          <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#1565C0]">
            <span aria-hidden className="h-px w-6 bg-[#1565C0]/60" />
            20 Production Engineering Disciplines
          </span>

          <h1 className="text-3xl sm:text-5xl font-display font-extrabold text-[#121826] leading-[1.08] tracking-tight">
            Our Services
          </h1>

          <p className="text-sm sm:text-base text-[#52677C] max-w-2xl mx-auto leading-relaxed mb-4">
            20 services, from business websites and e-commerce to CRM, mobile apps, SaaS and AI agents. Each one has a published starting price; pay online if the baseline fits, or book a ₹49 consultation for a custom quote.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#121826] hover:bg-[#1E293B] text-white font-semibold text-sm transition-all shadow-xs"
            >
              <span>Contact Us</span>
              <ArrowRight className="w-4 h-4 text-[#45D9D2]" />
            </Link>
            <Link
              href="/packages"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white hover:bg-[#F7F9FC] border border-[#DFE7EF] text-[var(--lit-navy,#0B2545)] font-semibold text-sm transition-all shadow-2xs"
            >
              <span>View Packages</span>
            </Link>
            <Link
              href="/book-consultation"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#1FA9A2]/10 hover:bg-[#1FA9A2]/20 border border-[#1FA9A2]/30 text-[#0E7A74] font-semibold text-sm transition-all"
            >
              <span>Book Consultation — ₹49</span>
            </Link>
          </div>
        </div>
      </section>
      <QuickAnswer question={QUICK_ANSWERS[0].q} answer={QUICK_ANSWERS[0].a} className="py-10" />


      {/* Reassurance Metrics Strip */}
      <section className="py-8 px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
          {[
            { label: "Services", value: `${SERVICE_COUNT} Services`, note: "Web, AI, Cloud & Software" },
            { label: "Pricing", value: "Starting Prices", note: "Published for every service" },
            { label: "Code Ownership", value: "100% Client Owned", note: "IP Transferred on Completion" },
            { label: "Warranty Support", value: "30 Days Included", note: "Post-Launch Assurance" },
          ].map((metric) => (
            <div
              key={metric.label}
              className="rounded-2xl border border-[#DFE7EF] bg-white p-5 sm:p-6 text-center shadow-xs hover:shadow-md hover:border-[#1FA9A2]/40 transition-all duration-200"
            >
              <p className="text-xl sm:text-2xl font-display font-bold text-[var(--lit-navy,#0B2545)] tracking-tight">
                {metric.value}
              </p>
              <p className="text-[11px] sm:text-xs font-mono text-[var(--lit-blue,#1565C0)] uppercase tracking-wider mt-1 font-semibold">
                {metric.label}
              </p>
              <p className="text-[11px] text-[var(--lit-text-muted,#52677C)] mt-1 hidden sm:block">
                {metric.note}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="px-6 lg:px-8 max-w-6xl mx-auto pt-6">
        <LitFilm id="scale" />
      </section>

      {/* Services Grid (all services) */}
      <section className="px-6 lg:px-8 max-w-7xl mx-auto py-10">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-xs font-mono font-semibold uppercase tracking-[0.16em] text-[#1FA9A2] mb-2">
            Service Catalog
          </p>
          <h2 className="text-2xl sm:text-4xl font-display font-bold text-[var(--lit-navy,#0B2545)]">
            Explore All {SERVICE_COUNT} Services
          </h2>
          <p className="text-sm text-[var(--lit-text-muted,#52677C)] mt-2">
            Every service has a published starting price and baseline scope. The final price depends on your requirements.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 mb-20">
          {servicesData.map((svc) => {
            const Icon = iconMap[svc.icon] ?? Layers;
            const categoryTag = SERVICE_TAGS[svc.slug] ?? "Specialized Service";
            return (
              <div
                key={svc.slug}
                className="group relative flex flex-col justify-between rounded-2xl border border-[#DFE7EF] bg-white hover:border-[#1FA9A2]/40 hover:shadow-md transition-all duration-300 shadow-xs overflow-hidden"
              >
                {/* Visual Architecture Animation Canvas */}
                <ServiceCardAnimation
                  slug={svc.slug}
                  title={svc.title}
                  categoryTag={categoryTag}
                  Icon={Icon}
                />

                {/* Content */}
                <div className="p-6 sm:p-7 flex flex-col flex-1 justify-between">
                  <div>
                    <h3 className="text-lg sm:text-xl font-bold font-display text-[var(--lit-navy,#0B2545)] mb-1.5 group-hover:text-[var(--lit-blue,#1565C0)] transition-colors leading-snug">
                      {svc.title}
                    </h3>
                    <p className="text-[11px] font-semibold mb-3 tracking-wider uppercase font-mono text-[#1FA9A2]">
                      {svc.subtitle}
                    </p>
                    <p className="text-xs sm:text-sm text-[var(--lit-text-muted,#52677C)] mb-6 leading-relaxed">
                      {oneLineText(svc.description)}
                    </p>
                    {(() => {
                      const plan = getServicePlan(svc.slug);
                      return plan ? (
                        <p className="mb-5 text-sm text-[var(--lit-navy,#0B2545)]">
                          <span className="text-[11px] uppercase tracking-wider text-[var(--lit-text-muted,#52677C)] mr-1.5">Starting from</span>
                          <strong className="font-display text-lg">{formatPaise(plan.startingPricePaise)}</strong>
                          {plan.unit === "month" ? <span className="text-xs text-[var(--lit-text-muted,#52677C)]">/mo</span> : null}
                          {GST_REGISTERED ? <span className="text-[11px] text-[var(--lit-text-muted,#52677C)]"> + GST</span> : null}
                        </p>
                      ) : null;
                    })()}

                    {svc.whatWeBuild && svc.whatWeBuild.length > 0 && (
                      <div className="space-y-2 mb-6 pt-4 border-t border-[#DFE7EF]">
                        {svc.whatWeBuild.slice(0, 3).map((item, idx) => (
                          <div key={idx} className="flex items-start gap-2 text-xs text-[var(--lit-ink,#121826)]">
                            <CheckCircle2 className="mt-0.5 w-3.5 h-3.5 shrink-0 text-[#1FA9A2]" />
                            <span className="min-w-0">{item}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="pt-4 border-t border-[#DFE7EF] flex items-center justify-between mt-auto">
                    <Link
                      href={`/services/${svc.slug}`}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--lit-navy,#0B2545)] group-hover:text-[var(--lit-blue,#1565C0)] transition-colors"
                    >
                      <span>View details &amp; pay</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform text-[#1FA9A2]" />
                    </Link>
                    <Link
                      href={`/book-consultation?topic=${encodeURIComponent(svc.title)}`}
                      className="text-xs text-[var(--lit-text-muted,#52677C)] hover:text-[var(--lit-navy,#0B2545)] font-medium transition-colors"
                    >
                      Consult — ₹49
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <RepairBanner className="-mt-10 mb-16" />

        <LitReelRail
          className="mb-16"
          title="How we build, in 60 seconds"
          subtitle="Tap a video to watch with sound."
          ids={["stack", "premium-web", "ai-agents", "cdn"]}
        />

        {/* Enterprise Architecture Banner */}
        <div className="rounded-3xl border border-[#DFE7EF] bg-white p-8 sm:p-12 text-center relative overflow-hidden shadow-xs mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#1FA9A2]/25 bg-[#1FA9A2]/10 text-[#0E7A74] text-xs font-mono font-semibold tracking-wider uppercase mb-4">
            <Cpu className="w-3.5 h-3.5" />
            <span>Custom Architecture Engineering</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-display font-bold text-[var(--lit-navy,#0B2545)] tracking-tight mb-4">
            Need a Bespoke Architecture or High-Volume Pipeline?
          </h2>
          <p className="text-[var(--lit-text-muted,#52677C)] max-w-2xl mx-auto mb-8 text-sm sm:text-base leading-relaxed">
            Book a ₹49 consultation with our technical team. We analyse your requirements and send a written technical plan and itemised quotation.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/book-consultation"
              className="inline-flex items-center gap-2 px-6 sm:px-8 py-3.5 rounded-xl bg-[var(--lit-navy,#0B2545)] text-white font-semibold text-sm hover:bg-[#133966] transition-all shadow-xs"
            >
              <span>Book Consultation — ₹49</span>
              <ArrowRight className="w-4 h-4 text-[#45D9D2]" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#F7F9FC] hover:bg-[#F1ECFF]/50 border border-[#DFE7EF] text-sm font-semibold text-[var(--lit-navy,#0B2545)] transition-all"
            >
              <span>Contact Us</span>
            </Link>
          </div>
        </div>

        <CTASection
          title="Ready to Build Your System?"
          subtitle="See starting prices for every service, or book a ₹49 consultation for a custom quote."
          primaryCta={{ label: "View Pricing", href: "/pricing#services" }}
          secondaryCta={{ label: "Book Consultation — ₹49", href: "/book-consultation" }}
        />
      </section>
    </div>
  );
}
