import type { Metadata } from 'next';
import { COMPANY } from '@/config/company';
import ReferenceHero from '@/features/home/components/reference-hero';
import CredentialsStripSection from '@/features/home/components/credentials-strip-section';
import ServicesSection from '@/features/home/components/services-section';
import WhyUsSection from '@/features/home/components/why-us-section';
import HowItWorksSection from '@/features/home/components/how-it-works-section';
import TestimonialsSection from '@/features/home/components/testimonials-section';
import AboutSection from '@/features/home/components/about-section';
import TechStackMarqueeSection from '@/features/home/components/tech-stack-marquee-section';
import PackagesSection from '@/features/home/components/packages-section';
import TrustBadgesSection from '@/features/home/components/trust-badges-section';
import ConnectSection from '@/features/home/components/connect-section';
import InstagramFeedSection from '@/features/home/components/instagram-feed-section';
import ConsultationCTA from '@/features/leads/components/consultation-cta';
import LitFilm from '@/components/media/lit-film';
import LitReelRail from '@/components/media/lit-reel-rail';

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  title: 'Logic Intelligence Technologies | AI & Software, Coimbatore',
  description:
    'AI and software company in Coimbatore, India. We build websites, web and mobile apps, AI assistants and automation, with published prices and a written scope.',
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: 'https://www.logicintelligencetechnologies.in',
    siteName: COMPANY.legalName,
    title: 'Logic Intelligence Technologies | AI & Software, Coimbatore',
    description:
      'Digital products, AI systems, and healthcare technology, designed around the people who use them.',
    images: ['https://www.logicintelligencetechnologies.in/assets/og-banner.jpg'],
  },
};

export default function HomePage() {
  return (
    <div className="reference-home">
      <ReferenceHero />
      <CredentialsStripSection />
      <section className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <LitFilm id="lit-rebrand" />
      </section>
      <ServicesSection />
      <WhyUsSection />
      <HowItWorksSection />
      <TestimonialsSection />
      <AboutSection />
      <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <LitReelRail
          title="Inside LIT"
          subtitle="Short explainers on how we build. Tap a video to watch with sound."
          ids={["ai-agents", "premium-web", "stack", "cdn", "blast-radius", "system-basics"]}
        />
      </section>
      <TechStackMarqueeSection />
      <PackagesSection />
      <TrustBadgesSection />
      <ConnectSection />
      <InstagramFeedSection />
      <ConsultationCTA />
    </div>
  );
}
