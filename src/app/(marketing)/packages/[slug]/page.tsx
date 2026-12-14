import { GST_REGISTERED, GST_PRICE_NOTE } from "@/config/tax";
import { packagesData } from "@/data/packagesData";
import { servicesData } from "@/data/servicesData";
import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import BackButton from "@/components/navigation/back-button";
import JsonLd from "@/components/seo/json-ld";
import { breadcrumb } from "@/lib/seo/schema";
import CTASection from "@/components/ui/cta-section";
import SpecSheetView from "@/components/specs/spec-sheet-view";
import { getPackagePlan } from "@/config/catalog";
import { getSpecSheet } from "@/data/specSheets";

export function generateStaticParams() {
  return packagesData.map((pkg) => ({ slug: pkg.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const pkg = packagesData.find((p) => p.slug === slug);
  if (!pkg) return { title: "Not Found | Logic Intelligence Technologies" };

  const ogUrl = "/assets/og-banner.jpg";
  const description = `${pkg.subtitle}. ${pkg.price}${GST_REGISTERED ? " + GST" : ""}. ${pkg.delivery}.`;
  return {
    title: `${pkg.title} | Logic Intelligence Technologies`,
    description,
    alternates: { canonical: `/packages/${slug}` },
    openGraph: {
      title: pkg.title,
      description,
      images: [{ url: ogUrl, width: 1200, height: 630, alt: pkg.title }],
    },
    twitter: { card: "summary_large_image", title: pkg.title, description, images: [ogUrl] },
  };
}

export default async function PackageDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  // Services have their own pages; old /packages/<service> links go there.
  if (servicesData.some((s) => s.slug === slug)) permanentRedirect(`/services/${slug}`);

  const pkg = packagesData.find((p) => p.slug === slug);
  const plan = getPackagePlan(slug);
  const sheet = getSpecSheet(slug);
  if (!pkg || !plan || !sheet) notFound();

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="min-h-screen bg-white text-[var(--lit-ink,#121826)] selection:bg-[#E7F3FF] selection:text-[#1565C0] pt-28 sm:pt-36 pb-20 overflow-x-hidden"
    >
      <JsonLd
        data={breadcrumb([
          { name: "Home", path: "/" },
          { name: "Packages", path: "/packages" },
          { name: pkg.title, path: `/packages/${slug}` },
        ])}
      />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="mb-6">
          <BackButton fallbackHref="/packages" label="Back to Packages" inline />
        </div>

        <SpecSheetView
          eyebrow="Package Specifications"
          title={pkg.title}
          subtitle={pkg.subtitle}
          plan={plan}
          sheet={sheet}
        />

        <div className="mt-12">
          <CTASection
            title="Ready to Launch This Package?"
            subtitle="Pay the starting package online, or book a ₹49 consultation with our technical lead for a custom quote."
            primaryCta={{ label: "Book Consultation — ₹49", href: `/book-consultation?topic=${encodeURIComponent(pkg.title)}` }}
            secondaryCta={{ label: "See All Prices", href: "/pricing#services" }}
          />
        </div>
      </div>
    </main>
  );
}
