import { Metadata } from "next";
import BackButton from "@/components/navigation/back-button";
import JsonLd from "@/components/seo/json-ld";
import { breadcrumb } from "@/lib/seo/schema";
import { Sparkles } from "lucide-react";
import PageShell from "@/components/layout/page-shell";
import CTASection from "@/components/ui/cta-section";
import { blogPosts } from "@/data/blogData";
import BlogFilterableList from "./components/BlogFilterableList";

export const metadata: Metadata = {
  title: "Engineering Blog & Technical Insights | Logic Intelligence Technologies",
  description: "Executive guides and architectural insights on web development, custom software, AI integration, and production systems.",
  alternates: {
    canonical: "/blog",
  },
  openGraph: {
    title: "Engineering Blog | Logic Intelligence Technologies",
    description: "Expert guides on web development, AI, and building software for the modern web — written for founders and CTOs.",
    images: [{ url: "/api/og?title=Engineering+Blog&category=Technical+Insights", width: 1200, height: 630, alt: "Logic Intelligence Blog" }],
  },
};

export default function BlogListPage() {
  const posts = [...blogPosts].sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );

  return (
    <PageShell>
      <main
        id="main-content"
        tabIndex={-1}
        className="min-h-screen bg-white text-[var(--lit-ink,#121826)] selection:bg-[#E7F3FF] selection:text-[#1565C0] pt-28 sm:pt-36 pb-20 overflow-x-hidden"
      >
        <JsonLd
          data={breadcrumb([
            { name: "Home", path: "/" },
            { name: "Blog", path: "/blog" },
          ])}
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Back Navigation */}
          <div className="mb-6">
            <BackButton fallbackHref="/" label="Home" inline />
          </div>

          {/* Hero Section (CSC Circle Centered-Dash Style) */}
          <div className="mb-16 md:mb-20 text-center max-w-3xl mx-auto flex flex-col items-center gap-4">
            <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.18em] uppercase text-[#1565C0]">
              <span aria-hidden className="h-px w-6 bg-[#1565C0]/60" />
              Engineering &amp; Architecture Insights
            </span>

            <h1 className="font-poppins text-3xl sm:text-5xl font-extrabold text-[#121826] tracking-tight leading-[1.08]">
              Engineering &amp; Architecture Blog
            </h1>

            <p className="text-sm sm:text-base text-[#52677C] leading-relaxed max-w-2xl mx-auto">
              In-depth technical guides written by practicing software architects — unbiased breakdowns on software economics, build-versus-buy frameworks, and resilient systems.
            </p>
          </div>

          {/* Filterable Articles Grid & Newsletter */}
          <BlogFilterableList posts={posts} />

          {/* Canonical Enterprise CTA */}
          <div className="mt-20">
            <CTASection
              title="Have a Complex Software Architecture Question?"
              subtitle="Discuss your system requirements, performance bottlenecks, or build-vs-buy decisions directly with our lead architects."
              primaryCta={{
                label: "Book Consultation",
                href: "/book-consultation",
              }}
              secondaryCta={{
                label: "Resources",
                href: "/resources",
              }}
            />
          </div>
        </div>
      </main>
    </PageShell>
  );
}
