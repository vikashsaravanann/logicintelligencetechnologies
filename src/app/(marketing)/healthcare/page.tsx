import type { Metadata } from 'next';
import { COMPANY } from '@/config/company';
import { SITE, healthcarePlatformNode, breadcrumb } from '@/lib/seo/schema';
import BackButton from '@/components/navigation/back-button';
import HealthcareHero from './sections/hero';
import HealthcareOverview from './sections/overview';
import HealthcareAudience from './sections/audience';
import HealthcareCapabilities from './sections/capabilities';
import HealthcareBenefits from './sections/benefits';
import HealthcareOnboarding from './sections/onboarding';
import HealthcareCTA from './sections/cta';

export const metadata: Metadata = {
  title: 'LIT Healthcare — Smart Hospital Management & Healthcare Intelligence',
  description:
    'LIT Healthcare by Logic Intelligence Technologies is a comprehensive hospital and clinic management platform. Multi-organization architecture, role-based workspaces, patient management, clinical records, pharmacy, billing and more.',
  alternates: { canonical: `${SITE}/healthcare` },
  openGraph: {
    title: 'LIT Healthcare — Smart Hospital Management',
    description:
      'A connected healthcare operations platform for clinics, hospitals, and healthcare groups. Role-based workspaces, facility-aware access, and structured clinical workflows.',
    images: [{ url: COMPANY.bannerPath, width: 1200, height: 630, alt: 'LIT Healthcare Platform' }],
  },
  keywords: [
    'LIT Healthcare',
    'hospital management system',
    'clinic management software',
    'healthcare platform India',
    'smart hospital',
    'role-based healthcare workspace',
    'patient management system',
    'hospital billing software',
    'Logic Intelligence Technologies healthcare',
  ],
};

export default function HealthcarePage() {
  const ldJson = {
    '@context': 'https://schema.org',
    '@graph': [
      healthcarePlatformNode(),
      breadcrumb([
        { name: 'Home', path: '/' },
        { name: 'LIT Healthcare', path: '/healthcare' },
      ]),
    ],
  };

  return (
    <main id="main-content" tabIndex={-1} className="min-h-screen bg-white text-[#121826] selection:bg-[#E7F3FF] selection:text-[#1565C0] pt-28 sm:pt-36 pb-20 overflow-x-hidden">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(ldJson) }}
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-4">
        <BackButton fallbackHref="/products" label="Back to Products" inline />
      </div>
      <HealthcareHero />
      <HealthcareOverview />
      <HealthcareAudience />
      <HealthcareCapabilities />
      <HealthcareBenefits />
      <HealthcareOnboarding />
      <section id="plans" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-t border-[#DFE7EF]">
        <div className="max-w-2xl mb-10">
          <span className="inline-block font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#1565C0]">
            Healthcare Plans &amp; Licensing
          </span>
          <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-[#121826]">
            Flexible Clinic &amp; Multi-Hospital Deployment Tiers
          </h2>
          <p className="mt-2 text-sm text-[#52677C]">
            Dedicated row-level isolated clinical workspaces with OPD/IPD, billing, pharmacy, and role-based staff portals.
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {[
            { name: "Clinic Starter", scope: "Single OPD clinic · up to 10 staff seats", cta: "Book Consultation" },
            { name: "Hospital Core", scope: "Multi-department OPD/IPD, lab, pharmacy & billing", cta: "Book Consultation" },
            { name: "Enterprise Group", scope: "Multi-branch hospital chain · custom HL7/FHIR & SLA", cta: "Book Consultation" },
          ].map((tier) => (
            <div key={tier.name} className="rounded-2xl border border-[#DFE7EF] bg-white p-6 shadow-xs flex flex-col justify-between space-y-5">
              <div>
                <h3 className="text-lg font-bold text-[#121826]">{tier.name}</h3>
                <p className="mt-2 text-sm text-[#52677C]">{tier.scope}</p>
              </div>
              <a
                href="/book-consultation"
                className="inline-flex items-center justify-center rounded-xl bg-[#121826] px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800 transition-colors"
              >
                {tier.cta}
              </a>
            </div>
          ))}
        </div>
      </section>
      <HealthcareCTA />
    </main>
  );
}
