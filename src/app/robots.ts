import { MetadataRoute } from 'next';
import { COMPANY } from '@/config/company';

export const dynamic = 'force-static';

/** Private areas: portals, client links, auth and APIs. Never crawled by anyone. */
const PRIVATE_DISALLOW = [
  '/admin', '/staff', '/client', '/profile', '/settings', '/logic/', '/logic$', '/dashboard', '/api/',
  '/engagement', '/quotation', '/payment', '/pay/', '/proposal', '/agreement',
  '/handover', '/onboard', '/onboarding', '/enterprise-checklist', '/login',
  '/reset-password', '/auth', '/booking/', '/support/', '/share/',
];

/** Search and AI-answer crawlers that may read every public page and the AI knowledge files. */
const DISCOVERY_BOTS = [
  'Googlebot', 'Bingbot', 'Applebot', 'DuckDuckBot', 'YandexBot', 'Yeti',
  'OAI-SearchBot', 'ChatGPT-User', 'GPTBot',
  'Claude-SearchBot', 'Claude-User', 'ClaudeBot',
  'PerplexityBot', 'Perplexity-User',
  'Google-Extended', 'Applebot-Extended', 'Meta-ExternalAgent', 'DeepSeekBot',
];

export default function robots(): MetadataRoute.Robots {
  const baseUrl = COMPANY.websiteUrl.replace(/\/$/, '');
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: PRIVATE_DISALLOW },
      {
        userAgent: DISCOVERY_BOTS,
        allow: ['/', '/llms.txt', '/llms-full.txt', '/llms/'],
        disallow: PRIVATE_DISALLOW,
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
