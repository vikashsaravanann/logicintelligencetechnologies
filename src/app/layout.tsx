import type { Metadata, Viewport } from 'next';
import PondRipple from "@/components/effects/pond-ripple";
import { Poppins, Lora, JetBrains_Mono } from 'next/font/google';
import Script from 'next/script';
import './globals.css';
import { COMPANY } from '@/config/company';
import { organizationNode, websiteNode } from '@/lib/seo/schema';
import { Toaster } from 'sonner';
import { ThemeProvider } from '@/components/theme/theme-provider';
import GlobalBackground from '@/components/ui/global-background';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { LitAnalytics } from '@/components/analytics/lit-analytics';
import { AutoBreadcrumbsJsonLd } from '@/components/seo/AutoBreadcrumbsJsonLd';
import InitialLoader from '@/components/motion/initial-loader';
import RouteTransitionHost from '@/components/motion/route-transition-host';
import Footer from '@/components/layout/footer';

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800'],
  display: 'swap',
  preload: true,
  adjustFontFallback: true,
  variable: '--font-poppins-var',
});

const lora = Lora({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  display: 'swap',
  preload: false,
  variable: '--font-lora-var',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  display: 'swap',
  preload: false,
  variable: '--font-jetbrains-var',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#0B1628' },
    { media: '(prefers-color-scheme: light)', color: '#F7F9FC' },
  ],
};

export const metadata: Metadata = {
  title: {
    default: 'Logic Intelligence Technologies | AI & Software Engineering, Coimbatore',
    template: '%s',
  },
  description:
    'Logic Intelligence Technologies is an AI and software engineering company in Coimbatore, India: 20 services with published starting prices, plus Logic Voice, Groundline and Health Care.',
  keywords: [
    'Logic Intelligence Technologies',
    'AI technology company',
    'AI products',
    'AI automation',
    'AI agents',
    'Health Care',
    'healthcare platform',
    'hospital management system',
    'clinic management',
    'Logic Voice',
    'AI voice assistant',
    'personal AI assistant',
    'voice-first AI',
    'AI-powered automation',
    'Vikash Saravanan',
    'Coimbatore',
    'India',
  ],
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.logicintelligencetechnologies.in'
  ),
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: COMPANY.legalName,
    title: 'Logic Intelligence Technologies | AI & Software Engineering, Coimbatore',
    description:
      'Logic Intelligence Technologies is an AI and software engineering company in Coimbatore, India: 20 services with published starting prices, plus Logic Voice, Groundline and Health Care.',
    images: [
      {
        url: 'https://www.logicintelligencetechnologies.in/assets/og-banner.jpg',
        secureUrl: 'https://www.logicintelligencetechnologies.in/assets/og-banner.jpg',
        width: 1200,
        height: 630,
        type: 'image/jpeg',
        alt: 'Logic Intelligence Technologies — Where Logic Meets Innovation',
      },
      {
        url: 'https://www.logicintelligencetechnologies.in/assets/og-banner.png',
        secureUrl: 'https://www.logicintelligencetechnologies.in/assets/og-banner.png',
        width: 1200,
        height: 630,
        type: 'image/png',
        alt: 'Logic Intelligence Technologies — Where Logic Meets Innovation',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Logic Intelligence Technologies | AI & Software Engineering, Coimbatore',
    description:
      'Logic Intelligence Technologies is an AI and software engineering company in Coimbatore, India: 20 services with published starting prices, plus Logic Voice, Groundline and Health Care.',
    images: ['https://www.logicintelligencetechnologies.in/assets/og-banner.jpg'],
  },
  icons: {
    icon: [
      { url: '/icon-48.png', sizes: '48x48', type: 'image/png' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/assets/logo-icon.jpg', type: 'image/jpeg' },
    ],
    apple: [{ url: '/apple-icon.png', sizes: '180x180', type: 'image/png' }],
    shortcut: '/favicon.ico',
  },
  manifest: '/site.webmanifest',
  verification: {
    google: '37m02DgA2U-ZJ40jbzGhSw3l4UluW2B-Y_0g5b069K8',
    other: {
      'naver-site-verification': '87bb7556d3074f2fdc46420853dc7856',
    },
  },
};

export default function RootLayout({
  children,
  modal,
}: {
  children: React.ReactNode;
  modal: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning className={`${poppins.variable} ${lora.variable} ${jetbrainsMono.variable} overflow-x-hidden w-full max-w-[100vw]`}>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta name="naver-site-verification" content="87bb7556d3074f2fdc46420853dc7856" />
        <link rel="icon" href="/icon-48.png" type="image/png" sizes="48x48" />
        <link rel="icon" href="/assets/logo-icon.jpg" type="image/jpeg" />
        <link rel="apple-touch-icon" href="/apple-icon.png" sizes="180x180" />
        <link rel="shortcut icon" href="/favicon.ico" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [organizationNode(), websiteNode()],
            }),
          }}
        />
      </head>
      <body className={`${poppins.className} m-0 p-0 w-full max-w-[100vw] overflow-x-hidden bg-white`}>
        <a href="#main-content" className="lit-skip">Skip to main content</a>
        <AutoBreadcrumbsJsonLd />
        <InitialLoader />
          <RouteTransitionHost />
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false} disableTransitionOnChange>
          <GlobalBackground />
          <Toaster position="top-right" richColors />
          <PondRipple />
          {children}
          {modal}
          <Footer />
          <SpeedInsights />
          <LitAnalytics />
          {process.env.NODE_ENV === 'development' && (
            <Script type="module" src="http://localhost:7331/inject.js" strategy="afterInteractive" />
          )}
        </ThemeProvider>
      </body>
    </html>
  );
}
