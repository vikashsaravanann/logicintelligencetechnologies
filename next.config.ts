import type { NextConfig } from 'next';
import { withSentryConfig } from '@sentry/nextjs/config';
import { aliasRedirects } from './src/config/site-links';

/**
 * Old project step addresses and the nine steps they belong to today. Kept here, and not
 * imported from the project code, so that a change in the app can never break a link that
 * is already printed in an email or in an approved WhatsApp template.
 */
const OLD_STEP_TO_NEW: Readonly<Record<string, string>> = {
  checklist: 'requirements',
  discovery: 'requirements',
  'technical-discovery': 'requirements',
  proposal: 'quotation',
  acceptance: 'quotation',
  sow: 'agreement',
  'initial-invoice': 'advance-payment',
  'initial-payment': 'advance-payment',
  onboarding: 'onboarding',
  'technical-spec': 'onboarding',
  architecture: 'onboarding',
  development: 'development',
  'delivery-acceptance': 'delivery',
  uat: 'delivery',
  'final-payment': 'final-payment',
  handover: 'handover',
  support: 'support',
  'sla-support': 'support',
  'request-correction': 'correction',
  correction: 'correction',
};

const PROJECT_STEP_REDIRECTS = Object.entries(OLD_STEP_TO_NEW).map(([oldStep, newStep]) => ({
  source: `/engagement/:ref/${oldStep}`,
  destination: `/client/projects/:ref/${newStep}`,
  permanent: true,
}));

const canUploadSentrySourceMaps = Boolean(
  process.env.SENTRY_AUTH_TOKEN && process.env.SENTRY_ORG && process.env.SENTRY_PROJECT,
);

const nextConfig: NextConfig = {
  async redirects() {
    return [
      // Common wrong paths (/career, /contact-us, …) go to the real page instead of a 404.
      ...aliasRedirects(),
      { source: '/maintenance', destination: '/maintenance/plans', permanent: true },
      { source: '/docs/jobs-leadership.pdf', destination: '/jobs', permanent: true },
      // Profile became Settings; kept only so links in already-sent emails keep working.
      { source: '/profile', destination: '/settings', permanent: true },
      // The old /dashboard portal was a non-functional mock; the real admin
      // tools live under /admin. Route the closest equivalents, then catch-all.
      // A project used to have its own portal at /engagement with thirteen steps. It now
      // lives inside the client workspace and has nine steps. These lines must stay for
      // ever: links in already approved WhatsApp templates and in sent emails point here.
      ...PROJECT_STEP_REDIRECTS,
      // Anything else under an old project link goes to today's step of that project.
      { source: '/engagement/:ref/:rest*', destination: '/client/projects/:ref', permanent: true },
      { source: '/engagement/:ref', destination: '/client/projects/:ref', permanent: true },
      { source: '/engagement', destination: '/client/projects', permanent: true },
      // Change requests became part of each project. Notices that were sent earlier still link here.
      { source: '/client/change-requests', destination: '/client/projects', permanent: true },
      { source: '/admin/engagements/:id', destination: '/admin/projects/:id', permanent: true },
      { source: '/admin/engagements', destination: '/admin/projects', permanent: true },
      // Direct shortlink & gateway aliases
      { source: '/company', destination: '/company/facts', permanent: true },
      { source: '/download', destination: '/downloads', permanent: true },
      { source: '/plans', destination: '/logic/plans', permanent: false },
      { source: '/client', destination: '/client/dashboard', permanent: false },
      { source: '/auth', destination: '/login', permanent: false },
      { source: '/onboarding/:token', destination: '/onboard?token=:token', permanent: true },
      { source: '/admin/contracts', destination: '/admin/proposals', permanent: false },
      { source: '/admin/leads', destination: '/admin/intake', permanent: false },
      { source: '/admin/ai-leads', destination: '/admin/intake', permanent: false },
    ];
  },

  async headers() {
    // Security headers applied to every route (OPS02).
    // Content-Security-Policy is enforced via Content-Security-Policy-Report-Only
    // until rollout verification is complete; tighten to enforced CSP in a
    // follow-up migration once all frame/script sources are confirmed.
    const securityHeaders = [
      // Prevent MIME-type sniffing attacks.
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      // Block clickjacking - SAMEORIGIN allows our own portal iframes.
      { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
      // Limit referrer to origin for cross-origin requests.
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      // Restrict browser feature APIs not required by this application.
      {
        key: 'Permissions-Policy',
        // Our own pages may use the camera (Groundline studio, /logic photo upload) and the
        // microphone (/logic voice input); third-party frames may not.
        value: 'camera=(self), microphone=(self), geolocation=(), payment=(self "https://sdk.cashfree.com" "https://api.cashfree.com")',
      },
      // HSTS: 1 year for production; includeSubDomains guards sub-portals.
      {
        key: 'Strict-Transport-Security',
        value: 'max-age=31536000; includeSubDomains',
      },
      {
        key: 'Cross-Origin-Opener-Policy',
        value: 'same-origin-allow-popups',
      },
      {
        key: 'X-DNS-Prefetch-Control',
        value: 'on',
      },
      // Report-Only CSP: covers Next.js, Supabase, Vercel Analytics,
      // Google Fonts, company CDN, and PDF/iframe preview.
      {
        key: 'Content-Security-Policy-Report-Only',
        value: [
          "default-src 'self'",
          // Next.js requires 'unsafe-inline' for style injection; nonce-based
          // hardening is the next step after CSP report analysis.
          "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://va.vercel-scripts.com https://sdk.cashfree.com",
          "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
          "font-src 'self' https://fonts.gstatic.com data:",
          "img-src 'self' data: blob: https:",
          // Supabase storage for document previews and avatars.
          "frame-src 'self' blob: https://*.cashfree.com",
          // Supabase + Vercel API calls.
          "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://*.upstash.io https://va.vercel-scripts.com https://*.sentry.io https://*.ingest.sentry.io https://sdk.cashfree.com https://api.cashfree.com https://sandbox.cashfree.com https://*.cashfree.com",
          "object-src 'none'",
          "base-uri 'self'",
          "form-action 'self' https://*.cashfree.com",
        ].join('; '),
      },
    ];

    return [
      // Apply security headers to all routes.
      {
        source: '/:path*',
        headers: securityHeaders,
      },
      {
        source: '/assets/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
      {
        // Videos are never edited in place (new versions get new names), so cache for a week at the CDN.
        source: '/videos/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=604800, s-maxage=2592000, stale-while-revalidate=86400' },
        ],
      },
      {
        source: '/images/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
      {
        source: '/:path*.webp',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
      {
        source: '/:path*.jpg',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
      {
        source: '/:path*.png',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
      {
        source: '/install.sh',
        headers: [
          { key: 'Content-Type', value: 'text/plain; charset=utf-8' },
          { key: 'Cache-Control', value: 'public, max-age=60, stale-while-revalidate=300' },
        ],
      },
      {
        source: '/install.ps1',
        headers: [
          { key: 'Content-Type', value: 'text/plain; charset=utf-8' },
          { key: 'Cache-Control', value: 'public, max-age=60, stale-while-revalidate=300' },
        ],
      },
      {
        source: '/downloads/:file*.tgz',
        headers: [
          { key: 'Content-Type', value: 'application/gzip' },
          { key: 'Cache-Control', value: 'public, max-age=300, must-revalidate' },
        ],
      },
      {
        source: '/downloads/:file*.sha256',
        headers: [
          { key: 'Content-Type', value: 'text/plain; charset=utf-8' },
          { key: 'Cache-Control', value: 'public, max-age=300, must-revalidate' },
        ],
      },
      {
        // Mail programs load the fonts of our letters from another origin.
        source: '/email-assets/fonts/:path*',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: '*' },
          { key: 'Cross-Origin-Resource-Policy', value: 'cross-origin' },
        ],
      },
      {
        source: '/:path*.woff2',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
      // Never allow CDN or intermediate proxies to cache authenticated portals, tokenized documents, or API responses.
      {
        source: '/admin/:path*',
        headers: [
          { key: 'Cache-Control', value: 'private, no-store, no-cache, must-revalidate' },
        ],
      },
      {
        source: '/staff/:path*',
        headers: [
          { key: 'Cache-Control', value: 'private, no-store, no-cache, must-revalidate' },
        ],
      },
      {
        source: '/client/:path*',
        headers: [
          { key: 'Cache-Control', value: 'private, no-store, no-cache, must-revalidate' },
        ],
      },
      {
        source: '/api/:path*',
        headers: [
          { key: 'Cache-Control', value: 'private, no-store, no-cache, must-revalidate' },
        ],
      },
      {
        source: '/agreement/:path*',
        headers: [
          { key: 'Cache-Control', value: 'private, no-store, no-cache, must-revalidate' },
        ],
      },
      {
        source: '/proposal/:path*',
        headers: [
          { key: 'Cache-Control', value: 'private, no-store, no-cache, must-revalidate' },
        ],
      },
      // Signed-in pages and private client links: never stored by any shared cache.
      ...[
        '/profile', '/profile/:path*', '/engagement/:path*', '/quotation/:path*', '/payment/:path*',
        '/pay/:path*', '/order/:path*', '/handover/:path*', '/onboard', '/onboard/:path*', '/login', '/reset-password',
        '/support/:ticketId', '/enterprise-checklist/:path*', '/booking/:path*',
        '/logic/:path*', '/settings', '/settings/:path*', '/share/:path*',
      ].map((source) => ({
        source,
        headers: [
          { key: 'Cache-Control', value: 'private, no-store, no-cache, must-revalidate' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        ],
      })),
    ];
  },


  serverExternalPackages: ['pdf-parse', 'pdfjs-dist', 'mammoth', '@napi-rs/canvas'],

  // Enable the Next.js Image Optimization API (was fully disabled).
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 60 * 60 * 24 * 30, // 30 days
    dangerouslyAllowSVG: true,
    contentDispositionType: 'attachment',
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    remotePatterns: [
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'graph.facebook.com' },
      { protocol: 'https', hostname: 'lh3.googleusercontent.com' },
      { protocol: 'https', hostname: 'lcmbwalrupoyparxsnjw.supabase.co', pathname: '/storage/v1/object/public/avatars/**' },
    ],
  },

  // Prefer modern JS output for smaller client bundles where supported.
  compiler: {
    removeConsole:
      process.env.NODE_ENV === 'production'
        ? { exclude: ['error', 'warn'] }
        : false,
  },

  experimental: {
    optimizePackageImports: ['lucide-react', 'framer-motion', 'recharts'],
  },
  outputFileTracingIncludes: {
    // Invoices, receipts and agreements are also created from page actions, not only from /api.
    '/**/*': [
      './src/lib/pdf/fonts/*',
      './src/lib/pdf/branded/assets/*',
      './public/images/logos/circular/lit-company-pdf.png',
    ],
    '/api/admin/company-documents/*': ['./src/lib/company-documents/assets/*'],
    '/api/**/*': [
      './node_modules/pdfjs-dist/legacy/build/pdf.mjs',
      './node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs',
      // Canvas globals pdfjs needs (DOMMatrix); its native Linux build is loaded at runtime.
      './node_modules/@napi-rs/canvas/**/*',
      './node_modules/@napi-rs/canvas-linux-x64-gnu/**/*',
    ],
  },
  // A few server files read from process.cwd(), so the tracer would otherwise copy
  // the whole project (170 MB of videos included) into every function. That pushed
  // each bundle to ~240 MB and split the app past the Hobby plan's 12-function cap.
  // These folders are served by the CDN and never read by server code.
  outputFileTracingExcludes: {
    '*': [
      './public/videos/**/*',
      './public/assets/**/*',
      './public/groundline/**/*',
      './public/og-image.png',
      './tsconfig.tsbuildinfo',
      './package-lock.json',
      './docs/audits/**/*',
      './docs/verification/**/*',
      './supabase/**/*',
      './tests/**/*',
      './scripts/**/*',
      './node_modules/pdfjs-dist/**/*.map',
    ],
  },
};

export default withSentryConfig(nextConfig, {
  authToken: canUploadSentrySourceMaps ? process.env.SENTRY_AUTH_TOKEN : undefined,
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  silent: !canUploadSentrySourceMaps,
  telemetry: false,
  sourcemaps: { upload: canUploadSentrySourceMaps },
  tunnelRoute: '/monitoring',
});
