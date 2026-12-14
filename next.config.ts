import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: '/vikashs-portfolio', destination: '/about', permanent: true },
      { source: '/vikashs-portfolio/:path*', destination: '/about', permanent: true },
      { source: '/vikash-portfolio', destination: '/about', permanent: true },
      { source: '/vikash-portfolio/:path*', destination: '/about', permanent: true },
      { source: '/client/profile', destination: '/profile', permanent: true },
      { source: '/admin/orders', destination: '/admin/payments', permanent: true },
      { source: '/maintenance', destination: '/maintenance/plans', permanent: true },
      { source: '/work/omniflow-ai', destination: '/work/ai-customer-chat', permanent: true },
      { source: '/work/kinetix-commerce', destination: '/work/online-store', permanent: true },
      { source: '/work/carepulse-health', destination: '/work/clinic-booking-system', permanent: true },
      { source: '/work/ledgergrid-os', destination: '/work/gst-billing-software', permanent: true },
      { source: '/work/voxdesk-ai', destination: '/work/ai-phone-receptionist', permanent: true },
      { source: '/work/aromakitchen-ops', destination: '/work/restaurant-ordering-system', permanent: true },
      { source: '/omni', destination: '/products/voice-shield', permanent: true },
      { source: '/omni/:path*', destination: '/products/voice-shield', permanent: true },
      { source: '/products/omni-publisher', destination: '/products/voice-shield', permanent: true },
      // The old /dashboard portal was a non-functional mock; the real admin
      // tools live under /admin. Route the closest equivalents, then catch-all.
      { source: '/dashboard/leads', destination: '/admin/leads', permanent: false },
      { source: '/dashboard/analytics', destination: '/admin/analytics', permanent: false },
      { source: '/dashboard/finances', destination: '/admin/invoices', permanent: false },
      { source: '/dashboard', destination: '/admin/command-center', permanent: false },
      { source: '/dashboard/:path*', destination: '/admin/command-center', permanent: false },
      // Engagement lifecycle stage route aliases
      { source: '/engagement/:ref/initial-payment', destination: '/engagement/:ref/initial-invoice', permanent: false },
      { source: '/engagement/:ref/technical-discovery', destination: '/engagement/:ref/discovery', permanent: false },
      { source: '/engagement/:ref/architecture', destination: '/engagement/:ref/technical-spec', permanent: false },
      { source: '/engagement/:ref/uat', destination: '/engagement/:ref/delivery-acceptance', permanent: false },
      { source: '/engagement/:ref/sla-support', destination: '/engagement/:ref/support', permanent: false },
      // Direct shortlink & gateway aliases
      { source: '/booking', destination: '/book-consultation', permanent: true },
      { source: '/company', destination: '/company/facts', permanent: true },
      { source: '/docs', destination: '/docs/api', permanent: true },
      { source: '/client', destination: '/client/dashboard', permanent: false },
      { source: '/auth', destination: '/login', permanent: false },
      { source: '/enterprise-checklist', destination: '/engagement', permanent: false },
      { source: '/proposal', destination: '/engagement', permanent: false },
      { source: '/quotation', destination: '/admin/quotations', permanent: false },
      { source: '/payment', destination: '/engagement', permanent: false },
      { source: '/handover', destination: '/engagement', permanent: false },
      { source: '/onboarding', destination: '/engagement', permanent: false },
      { source: '/onboarding/:token', destination: '/onboard?token=:token', permanent: true },
      { source: '/privacy-policy', destination: '/privacy', permanent: true },
      { source: '/terms-of-service', destination: '/terms', permanent: true },
      { source: '/products/lit-healthcare', destination: '/healthcare', permanent: true },
      { source: '/admin/checklists', destination: '/admin/checklist-invitations', permanent: true },
      { source: '/admin/checklists/:id', destination: '/admin/checklist-invitations/:id', permanent: true },
      { source: '/investor-brief', destination: '/investors', permanent: true },
      { source: '/sales', destination: '/book-consultation', permanent: true },
      { source: '/expertise', destination: '/services', permanent: true },
      { source: '/careers', destination: '/jobs', permanent: true },
      { source: '/knowledge-base', destination: '/help-center', permanent: true },
      { source: '/discovery', destination: '/ai-discovery', permanent: true },
      { source: '/community', destination: '/about', permanent: true },
      { source: '/press', destination: '/about', permanent: true },
      { source: '/healthcare/plans', destination: '/healthcare', permanent: true },
      { source: '/free-demo', destination: '/book-consultation', permanent: true },
      { source: '/solutions', destination: '/services', permanent: true },
      { source: '/solutions/:path*', destination: '/services/:path*', permanent: true },
      { source: '/admin/leads', destination: '/admin/intake?tab=enquiry', permanent: true },
      { source: '/admin/ai-leads', destination: '/admin/intake?tab=enquiry', permanent: true },
      { source: '/resources', destination: '/services', permanent: true },
      { source: '/resources/:path*', destination: '/services', permanent: true },
      { source: '/voice-shield', destination: '/products/voice-shield', permanent: true },
      { source: '/products/ai-voice-agents', destination: '/products/logic-voice', permanent: true },
      { source: '/products/ai-website-agents', destination: '/products/logic-voice', permanent: true },
      { source: '/ai', destination: '/products/logic-voice', permanent: true },
      { source: '/support/new', destination: '/support', permanent: true },
      { source: '/admin/contracts', destination: '/admin/proposals', permanent: false },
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
        value: 'camera=(), microphone=(), geolocation=(), payment=()',
      },
      // HSTS: 1 year for production; includeSubDomains guards sub-portals.
      {
        key: 'Strict-Transport-Security',
        value: 'max-age=31536000; includeSubDomains',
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
          "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://va.vercel-scripts.com https://sdk.cashfree.com https://api.cashfree.com https://sandbox.cashfree.com https://*.cashfree.com",
          "object-src 'none'",
          "base-uri 'self'",
          "form-action 'self' https://*.cashfree.com",
          "upgrade-insecure-requests",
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
        source: '/:path*.woff2',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
      {
        source: '/llms.txt',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400' },
        ],
      },
      {
        source: '/llms-full.txt',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400' },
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
    ];
  },


  serverExternalPackages: ['pdf-parse'],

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
    '/api/**/*': ['./public/fonts/**/*', './src/lib/pdf/fonts/**/*', './src/lib/pdf/assets/**/*'],
  },
};

export default nextConfig;
