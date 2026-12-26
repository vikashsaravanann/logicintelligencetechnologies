import { MetadataRoute } from 'next';
import { COMPANY } from '@/config/company';
import { REPAIR_PATH, CASINO_LINKS_PATH } from '@/config/website-repair';
import { packagesData } from '@/data/packagesData';
import { portfolioProjects } from '@/data/portfolioData';
import { blogPosts } from '@/data/blogData';
import { servicesData } from '@/data/servicesData';
import { industriesData } from '@/data/industriesData';
import { productsData, PRODUCT_HOME_ROUTES } from '@/data/productsData';
import { OPEN_ROLES, JOB_CATEGORIES } from '@/data/jobsRolesData';
import { features as groundlineFeatures } from '@/features/groundline/content/features';
import { LOGIC_VOICE_NAV } from '@/features/logic-voice/content';
import { AGENT_DOCS, API_REF_DOCS, SDK_DOCS } from '@/app/docs/data/docs-catalog';

export const dynamic = 'force-static';

// Verifiable content release baseline timestamp to avoid artificial lastmod spoofing
const LAST_RELEASE_DATE = new Date('2026-12-16T00:00:00.000Z');

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = COMPANY.websiteUrl.replace(/\/$/, '');

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'weekly', priority: 1 },
    { url: `${baseUrl}/logic`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'weekly', priority: 0.95 },
    { url: `${baseUrl}/about`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${baseUrl}/about/founder`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'monthly', priority: 0.85 },
    { url: `${baseUrl}/company/facts`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${baseUrl}/services`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${baseUrl}/industries`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${baseUrl}/products`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${baseUrl}/products/facts`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${baseUrl}/healthcare`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'weekly', priority: 0.95 },
    { url: `${baseUrl}/partners/csc-circle`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${baseUrl}/partners`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${baseUrl}${REPAIR_PATH}`, lastModified: new Date('2026-12-27T00:00:00.000Z'), changeFrequency: 'monthly', priority: 0.85 },
    { url: `${baseUrl}${CASINO_LINKS_PATH}`, lastModified: new Date('2026-12-27T00:00:00.000Z'), changeFrequency: 'monthly', priority: 0.8 },
    { url: `${baseUrl}/maintenance/plans`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${baseUrl}/pricing`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${baseUrl}/packages`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${baseUrl}/work`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/blog`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/jobs`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${baseUrl}/book-consultation`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${baseUrl}/support`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${baseUrl}/checklist`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${baseUrl}/contact`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${baseUrl}/investors`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${baseUrl}/architecture`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${baseUrl}/verify`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${baseUrl}/docs`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/docs/quickstart`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'monthly', priority: 0.75 },
    { url: `${baseUrl}/docs/mcp`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${baseUrl}/docs/auth`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'monthly', priority: 0.75 },
    { url: `${baseUrl}/docs/api`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'monthly', priority: 0.75 },
    { url: `${baseUrl}/docs/cookbook`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${baseUrl}/docs/cli`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'monthly', priority: 0.75 },
    { url: `${baseUrl}/downloads`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${baseUrl}/privacy`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${baseUrl}/security`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${baseUrl}/terms`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${baseUrl}/dpa`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${baseUrl}/acceptable-use`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${baseUrl}/delivery-policy`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${baseUrl}/refund-policy`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${baseUrl}/accessibility`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${baseUrl}/cookie-policy`, lastModified: LAST_RELEASE_DATE, changeFrequency: 'yearly', priority: 0.3 },
  ];

  const roleRoutes: MetadataRoute.Sitemap = OPEN_ROLES.map((role) => ({
    url: `${baseUrl}/jobs/apply/${role.id}`,
    lastModified: LAST_RELEASE_DATE,
    changeFrequency: 'monthly',
    priority: 0.5,
  }));
  const jobCategoryRoutes: MetadataRoute.Sitemap = JOB_CATEGORIES.map((c) => ({
    url: `${baseUrl}/jobs/category/${c.slug}`,
    lastModified: LAST_RELEASE_DATE,
    changeFrequency: 'monthly',
    priority: 0.6,
  }));
  const serviceRoutes: MetadataRoute.Sitemap = servicesData.map((svc) => ({
    url: `${baseUrl}/services/${svc.slug}`,
    lastModified: LAST_RELEASE_DATE,
    changeFrequency: 'monthly',
    priority: 0.8,
  }));

  const industryRoutes: MetadataRoute.Sitemap = industriesData.map((ind) => ({
    url: `${baseUrl}/industries/${ind.slug}`,
    lastModified: LAST_RELEASE_DATE,
    changeFrequency: 'monthly',
    priority: 0.7,
  }));

  const DEDUPED_STATIC_PRODUCT_SLUGS = new Set(Object.keys(PRODUCT_HOME_ROUTES));
  const productRoutes: MetadataRoute.Sitemap = productsData
    .filter((prod) => !DEDUPED_STATIC_PRODUCT_SLUGS.has(prod.slug))
    .map((prod) => ({
      url: `${baseUrl}/products/${prod.slug}`,
      lastModified: LAST_RELEASE_DATE,
      changeFrequency: 'monthly',
      priority: 0.8,
    }));


  const packageRoutes: MetadataRoute.Sitemap = packagesData.map((pkg) => ({
    url: `${baseUrl}/packages/${pkg.slug}`,
    lastModified: LAST_RELEASE_DATE,
    changeFrequency: 'monthly',
    priority: 0.7,
  }));

  const workRoutes: MetadataRoute.Sitemap = portfolioProjects.map((project) => ({
    url: `${baseUrl}/work/${project.slug}`,
    lastModified: LAST_RELEASE_DATE,
    changeFrequency: 'monthly',
    priority: 0.6,
  }));

  const blogRoutes: MetadataRoute.Sitemap = blogPosts.map((post) => ({
    url: `${baseUrl}/blog/${post.slug}`,
    lastModified: new Date(post.publishedAt),
    changeFrequency: 'monthly',
    priority: 0.6,
  }));

  // Product sections that live inside the company site.
  const productSectionRoutes: MetadataRoute.Sitemap = [
    ...['/groundline', '/groundline/features', '/groundline/how-it-works', '/groundline/about', '/groundline/studio'],
    ...groundlineFeatures.map((f) => `/groundline/features/${f.slug}`),
    ...LOGIC_VOICE_NAV.map((n) => n.href),
    '/ai-transparency',
    '/data-retention',
    // Developer platform (also served on console. and docs. subdomains; www is canonical)
    '/console',
    '/console/contact-sales',
    '/docs/pricing',
    '/docs/trust-center',
    '/docs/tools/coding-agents',
    '/docs/api-reference',
    ...SDK_DOCS.map((d) => `/docs/sdks/${d.slug}`),
    ...AGENT_DOCS.map((d) => `/docs/agents/${d.slug}`),
    ...API_REF_DOCS.map((d) => `/docs/api-reference/${d.slug}`),
    '/docs/programs/startup-program',
    '/docs/programs/reseller-program',
    '/docs/legal/refund-policy',
    '/docs/legal/sla',
  ].map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: LAST_RELEASE_DATE,
    changeFrequency: 'monthly' as const,
    priority: path === '/groundline' || path === '/logicvoice' ? 0.85 : path.startsWith('/ai-') || path.startsWith('/data-') ? 0.4 : 0.65,
  }));

  const allRoutes = [
    ...staticRoutes,
    ...productSectionRoutes,
    ...serviceRoutes,
    ...industryRoutes,
    ...productRoutes,
    ...packageRoutes,
    ...workRoutes,
    ...blogRoutes,
    ...jobCategoryRoutes,
    ...roleRoutes,
  ];

  const seen = new Set<string>();
  return allRoutes.filter((item) => {
    if (seen.has(item.url)) return false;
    seen.add(item.url);
    return true;
  });
}
