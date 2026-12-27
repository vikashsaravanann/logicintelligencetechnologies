import { MetadataRoute } from 'next';
import { COMPANY } from '@/config/company';

export const dynamic = 'force-static';

/** Private areas: portals, client links, auth, APIs, and signed-in AI chat threads. Never crawled by anyone. */
const PRIVATE_DISALLOW = [
  '/admin', '/staff', '/client', '/profile', '/settings',
  '/logic/new', '/logic/chat/', '/logic/project/', '/logic/projects', '/logic/plans',
  '/dashboard', '/api/',
  '/engagement', '/quotation', '/payment', '/pay/', '/order/', '/proposal', '/agreement',
  '/handover', '/onboard', '/onboarding', '/enterprise-checklist', '/login',
  '/reset-password', '/auth', '/booking/', '/support/', '/share/',
];

/** Search and AI-answer crawlers that may read every public page, /logic showcase, sitemap, and AI knowledge files. */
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
      {
        userAgent: '*',
        allow: ['/', '/logic', '/sitemap.xml', '/llms.txt', '/llms-full.txt', '/llms/'],
        disallow: PRIVATE_DISALLOW,
      },
      {
        userAgent: DISCOVERY_BOTS,
        allow: ['/', '/logic', '/sitemap.xml', '/llms.txt', '/llms-full.txt', '/llms/'],
        disallow: PRIVATE_DISALLOW,
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
