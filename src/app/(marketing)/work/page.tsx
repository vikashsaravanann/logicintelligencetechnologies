import { Metadata } from "next";
import BackButton from "@/components/navigation/back-button";
import JsonLd from "@/components/seo/json-ld";
import { breadcrumb, itemListNode } from "@/lib/seo/schema";
import { portfolioProjects } from "@/data/portfolioData";
import { COMPANY } from "@/config/company";
import MasonryGrid from "./masonry-grid";
import { Sparkles } from "lucide-react";
import CTASection from "@/components/ui/cta-section";

export const metadata: Metadata = {
  title: "Engineered Systems & Case Studies | Logic Intelligence Technologies",
  description:
    "Inspect our production AI SaaS platforms, omnichannel agent routers, headless commerce storefronts, and ABDM-ready Health Care architectures.",
  alternates: {
    canonical: "/work",
  },
  openGraph: {
    title: "Engineered Systems & Case Studies | Logic Intelligence Technologies",
    description:
      "Inspect our production AI SaaS platforms, omnichannel agent routers, headless commerce storefronts, and Health Care systems.",
    images: [{ url: COMPANY.bannerPath, width: 1200, height: 630, alt: "Logic Intelligence Technologies" }],
  },
};

export default function WorkPage() {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="min-h-screen bg-white text-[var(--lit-ink,#121826)] selection:bg-[#E7F3FF] selection:text-[#1565C0] pt-28 sm:pt-36 pb-20 overflow-x-hidden"
    >
      <JsonLd
        data={[
          breadcrumb([
            { name: "Home", path: "/" },
            { name: "Work", path: "/work" },
          ]),
          itemListNode(
            "Logic Intelligence Technologies Case Studies",
            portfolioProjects.map((p) => ({ name: p.title, path: `/work/${p.slug}` }))
          ),
        ]}
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Navigation Breadcrumb */}
        <div className="mb-6">
          <BackButton fallbackHref="/" label="Back to Home" inline />
        </div>

        {/* Header (CSC Circle Centered-Dash Style) */}
        <div className="text-center mb-16 max-w-3xl mx-auto flex flex-col items-center gap-4">
          <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.18em] uppercase text-[#1565C0]">
            <span aria-hidden className="h-px w-6 bg-[#1565C0]/60" />
            Production Architecture &amp; Delivery
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold font-poppins text-[#121826] tracking-tight leading-[1.08]">
            Engineered Systems &amp; Case Studies
          </h1>
          <p className="text-sm sm:text-base text-[#52677C] leading-relaxed max-w-2xl mx-auto">
            From omnichannel AI routers and low-latency voice agents to Health Care scheduling and headless E-Commerce engines, inspect how we architect production software.
          </p>
        </div>

        {/* Project Portfolio Grid with Category Filtering */}
        <MasonryGrid projects={portfolioProjects} />

        {/* Bottom CTA Banner */}
        <div className="mt-20">
          <CTASection
            title="Ready to Ship Your Next Production System?"
            subtitle="Partner with our engineering team to design deterministic AI workflows, scalable SaaS workspaces, and high-throughput commerce platforms."
            primaryCta={{ label: "Book Consultation", href: "/book-consultation" }}
            secondaryCta={{ label: "Contact Us", href: "/contact" }}
          />
        </div>
      </div>
    </main>
  );
}
