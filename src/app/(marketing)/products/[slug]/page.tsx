import JsonLd from "@/components/seo/json-ld";
import { productNode, organizationNode } from "@/lib/seo/schema";
import { clampDescription } from "@/lib/seo/metadata";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { BackButton } from "@/components/navigation/back-button";
import { productsData, PRODUCT_HOME_ROUTES } from "@/data/productsData";
import {
  CheckCircle2,
  Cpu,
  ArrowRight,
  ExternalLink,
  Terminal,
} from "lucide-react";
import SafeImage from "@/components/ui/safe-image";
import CTASection from "@/components/ui/cta-section";

interface Props {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;

const STATIC_DEDUPED_SLUGS = new Set(Object.keys(PRODUCT_HOME_ROUTES));

export async function generateStaticParams() {
  return productsData
    .filter((prod) => !STATIC_DEDUPED_SLUGS.has(prod.slug))
    .map((prod) => ({
      slug: prod.slug,
    }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const prod = productsData.find((p) => p.slug === slug);

  if (!prod) {
    return { title: "Product Not Found | Logic Intelligence Technologies" };
  }

  const ogUrl = "/assets/og-banner.jpg";

  return {
    title: `${prod.name} | Enterprise AI Platform | Logic Intelligence Technologies`,
    description: clampDescription(prod.description),
    alternates: {
      canonical: `/products/${slug}`,
    },
    openGraph: {
      title: prod.name,
      description: prod.tagline,
      images: [{ url: ogUrl, width: 1200, height: 630, alt: prod.name }],
    },
    twitter: {
      card: "summary_large_image",
      title: prod.name,
      description: prod.tagline,
      images: [ogUrl],
    },
  };
}

const STATUS_BADGES: Record<string, string> = {
  "Enterprise Ready": "bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]",
  "Live": "bg-[#E7F3FF] text-[#1565C0] border-[#BFDBFE]",
  "Active Development": "bg-[#FFF4D9] text-[#B45309] border-[#FDE68A]",
  "Beta": "bg-[#F1ECFF] text-[#7C3AED] border-[#DDD6FE]",
  "Prototype": "bg-[#F1ECFF] text-[#7C3AED] border-[#DDD6FE]",
  "In Development": "bg-[#FFF4D9] text-[#B45309] border-[#FDE68A]",
};

export default async function ProductDetailPage({ params }: Props) {
  const { slug } = await params;
  const prod = productsData.find((p) => p.slug === slug);

  // Products with their own section (/logicvoice, /groundline, /healthcare) have no /products/[slug] page.
  if (!prod || STATIC_DEDUPED_SLUGS.has(slug)) {
    notFound();
  }

  const visualSrc = `/images/products/${slug}.svg`;
  const isHealthcare = slug === "lit-healthcare";

  const statusClass =
    STATUS_BADGES[prod.status] ??
    "bg-[#F7F9FC] text-[var(--lit-navy,#0B2545)] border-[#DFE7EF]";

  const productLd = productNode(slug);

  return (
    <div className="min-h-screen bg-white text-[var(--lit-ink,#121826)] selection:bg-[#E7F3FF] selection:text-[#1565C0] pt-28 sm:pt-36 pb-20">
      {productLd ? <JsonLd data={[productLd, organizationNode()]} /> : null}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mb-6">
        <BackButton fallbackHref="/products" label="Back to Products" inline />
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 space-y-12 sm:space-y-16">
        {/* Product logo banner */}
        {prod.logo && slug === "campus-drivers" ? (
          <div className="flex items-center justify-center py-4 sm:py-8">
            {/* Transparent logo shown on its own, large, with no box behind it. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={prod.logo}
              alt={`${prod.name} logo`}
              width={320}
              height={320}
              className="w-48 h-48 sm:w-72 sm:h-72 object-contain"
            />
          </div>
        ) : prod.logo ? (
          <div className="relative w-full aspect-[21/9] sm:aspect-[24/9] rounded-3xl overflow-hidden border border-[#DFE7EF] shadow-xs">
            <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#F7F9FC] via-white to-[#E7F3FF]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={prod.logo} alt={`${prod.name} logo`} width={160} height={160} className="w-28 h-28 sm:w-40 sm:h-40 rounded-3xl object-cover shadow-sm" />
            </div>
          </div>
        ) : (
          <div className="relative w-full aspect-[21/9] sm:aspect-[24/9] rounded-3xl overflow-hidden border border-[#DFE7EF] shadow-xs bg-[#F7F9FC]">
            <SafeImage src={visualSrc} alt={`${prod.name} visual`} fill priority className="object-cover" />
          </div>
        )}

        {/* Hero Details */}
        <div className="border-b border-[#DFE7EF] pb-12 sm:pb-16 space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#1565C0]">
              <span aria-hidden className="h-px w-6 bg-[#1565C0]/60" />
              {prod.category}
            </span>
            <span
              className={`px-3 py-0.5 rounded-full border text-[10px] font-mono font-semibold uppercase tracking-wider ${statusClass}`}
            >
              {prod.status}
            </span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-display font-extrabold text-[#121826] tracking-tight leading-[1.08]">
            {prod.name}
          </h1>

          <p className="text-sm sm:text-base text-[#1565C0] font-mono font-bold tracking-wide uppercase">
            {prod.tagline}
          </p>

          <p className="text-base sm:text-lg text-[var(--lit-text-muted,#52677C)] leading-relaxed max-w-4xl font-normal">
            {prod.description}
          </p>

          <div className="flex flex-wrap items-center gap-3 sm:gap-4 pt-4">
            <Link
              href={`/book-consultation?topic=${encodeURIComponent(prod.name)}`}
              className="inline-flex min-h-[44px] items-center gap-2 px-6 py-3 rounded-xl bg-[var(--lit-navy,#0B2545)] text-white font-semibold text-xs uppercase tracking-wider hover:bg-[#133966] transition-all shadow-xs"
            >
              <span>Book Consultation — ₹49</span>
            </Link>

            {prod.howItWorks ? (
              <a
                href="#how-it-works"
                className="inline-flex min-h-[44px] items-center gap-2 px-6 py-3 rounded-xl border border-[#DFE7EF] bg-white text-[var(--lit-navy,#0B2545)] font-semibold text-xs uppercase tracking-wider hover:bg-[#F7F9FC] transition-all shadow-2xs"
              >
                <span>How it works</span>
                <ArrowRight className="w-4 h-4 text-[#1FA9A2]" />
              </a>
            ) : null}

            {isHealthcare && (
              <Link
                href="/healthcare#plans"
                className="inline-flex min-h-[44px] items-center gap-2 px-5 py-3 rounded-xl border border-[#1FA9A2]/30 bg-[#1FA9A2]/10 text-[#0E7A74] font-semibold text-xs uppercase tracking-wider hover:bg-[#1FA9A2]/20 transition-all"
              >
                <span>View Healthcare Plans</span>
              </Link>
            )}
          </div>
        </div>

        {prod.howItWorks ? (
          <section id="how-it-works" className="scroll-mt-32">
            <h2 className="text-lg font-bold font-display text-[var(--lit-navy,#0B2545)] uppercase tracking-wider mb-5">How it works</h2>
            <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {prod.howItWorks.map((step, i) => (
                <li key={step} className="rounded-2xl border border-[#DFE7EF] bg-white p-5 shadow-xs">
                  <span className="inline-flex w-8 h-8 items-center justify-center rounded-full bg-[#E7F3FF] text-[#1565C0] text-sm font-bold">{i + 1}</span>
                  <p className="mt-3 text-sm text-[var(--lit-ink,#121826)] leading-relaxed">{step}</p>
                </li>
              ))}
            </ol>
            <p className="mt-4 text-xs text-[var(--lit-text-muted,#52677C)]">
              We deploy {prod.name} for your organisation and configure it to your workflows. Book a consultation to see the prototype and get a quote.
            </p>
          </section>
        ) : null}

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {prod.metrics.map((m, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-[#DFE7EF] bg-white p-6 text-center space-y-1 shadow-xs hover:shadow-md hover:border-[#1FA9A2]/40 transition-all"
            >
              <div className="text-2xl sm:text-3xl font-display font-bold text-[var(--lit-navy,#0B2545)] font-mono">
                {m.value}
              </div>
              <div className="text-xs uppercase tracking-wider font-semibold text-[var(--lit-text-muted,#52677C)]">
                {m.label}
              </div>
            </div>
          ))}
        </div>

        {/* Features & Tech Stack */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
          <div className="rounded-3xl border border-[#DFE7EF] bg-white p-7 sm:p-8 space-y-6 shadow-xs">
            <h2 className="text-lg font-bold font-display text-[var(--lit-navy,#0B2545)] uppercase tracking-wider flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-[#1FA9A2]" />
              <span>Core Architectural Capabilities</span>
            </h2>
            <div className="space-y-3.5">
              {prod.features.map((f, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-3 text-sm text-[var(--lit-ink,#121826)] p-3 rounded-xl bg-[#F7F9FC] border border-[#DFE7EF]"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#1FA9A2] shrink-0 mt-0.5" />
                  <span className="leading-relaxed font-medium">{f}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-[#DFE7EF] bg-white p-7 sm:p-8 space-y-6 shadow-xs flex flex-col justify-between">
            <div>
              <h2 className="text-lg font-bold font-display text-[var(--lit-navy,#0B2545)] uppercase tracking-wider flex items-center gap-2.5 mb-3">
                <Cpu className="w-5 h-5 text-[#1565C0]" />
                <span>Engineered Technology Stack</span>
              </h2>
              <p className="text-xs text-[var(--lit-text-muted,#52677C)] leading-relaxed mb-6">
                Built using verified enterprise standards with deterministic backend validation, type-safe API boundaries, and low-latency execution pipelines.
              </p>
              <div className="flex flex-wrap gap-2">
                {prod.techStack.map((tech, idx) => (
                  <span
                    key={idx}
                    className="px-3.5 py-1.5 rounded-xl bg-[#F7F9FC] border border-[#DFE7EF] text-xs font-mono font-medium text-[var(--lit-ink,#121826)] hover:border-[#1FA9A2]/40 transition-colors"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Closing CTA */}
        <CTASection
          title={`Interested in Licensing or Deploying ${prod.name}?`}
          subtitle="Speak with our engineering directors to evaluate technical architecture, security requirements, and production rollout schedules."
          primaryCta={{ label: "Book Consultation — ₹49", href: "/book-consultation" }}
          secondaryCta={{ label: "Contact Us", href: "/contact" }}
        />
      </div>
    </div>
  );
}
