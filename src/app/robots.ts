import { MetadataRoute } from 'next';
import { COMPANY } from '@/config/company';

export const dynamic = 'force-static';

const PRIVATE_DISALLOW = [
  '/admin',
  '/admin/',
  '/staff',
  '/staff/',
  '/client',
  '/client/',
  '/api',
  '/api/',
  '/proposal',
  '/proposal/',
  '/quotation',
  '/quotation/',
  '/payment',
  '/payment/',
  '/enterprise-checklist',
  '/enterprise-checklist/',
  '/engagement',
  '/engagement/',
  '/handover',
  '/handover/',
  '/dashboard',
  '/dashboard/',
  '/profile',
  '/profile/',
];

export default function robots(): MetadataRoute.Robots {
  const baseUrl = COMPANY.websiteUrl.replace(/\/$/, '');

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: PRIVATE_DISALLOW,
      },
      {
        userAgent: ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'PerplexityBot', 'ClaudeBot', 'Google-Extended', 'Applebot-Extended'],
        allow: ['/', '/llms.txt', '/llms-full.txt'],
        disallow: PRIVATE_DISALLOW,
      },
      {
        userAgent: 'Yeti',
        allow: '/',
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
