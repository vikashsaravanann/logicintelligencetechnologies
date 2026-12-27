import { COMPANY } from "@/config/company";
import { servicesData } from "@/data/servicesData";
import { industriesData } from "@/data/industriesData";
import { productsData, PRODUCT_HOME_ROUTES } from "@/data/productsData";
import { packagesData } from "@/data/packagesData";
import { portfolioProjects } from "@/data/portfolioData";
import { blogPosts } from "@/data/blogData";
import { OPEN_ROLES } from "@/data/jobsRolesData";
import { features as groundlineFeatures } from "@/features/groundline/content/features";

export interface BreadcrumbSegment {
  name: string;
  path: string;
}

const ACRONYMS: Record<string, string> = {
  ai: "AI",
  api: "API",
  roi: "ROI",
  pdf: "PDF",
  sop: "SOP",
  rfc: "RFC",
  gst: "GST",
  lit: "LIT",
  ivr: "IVR",
  rag: "RAG",
  llm: "LLM",
  cms: "CMS",
  pwa: "PWA",
  qa: "QA",
  sla: "SLA",
  tn: "TN",
};

function formatSegmentTitle(segment: string): string {
  if (!segment) return "";
  const decoded = decodeURIComponent(segment);
  const parts = decoded.split(/[-_]/).filter(Boolean);
  return parts
    .map((word) => {
      const lower = word.toLowerCase();
      if (ACRONYMS[lower]) return ACRONYMS[lower];
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
}

// Canonical static registry of known high-priority routes
const STATIC_REGISTRY: Record<string, BreadcrumbSegment[]> = {
  "/": [{ name: "Home", path: "/" }],
  "/about": [
    { name: "Home", path: "/" },
    { name: "About Us", path: "/about" },
  ],
  "/about/founder": [
    { name: "Home", path: "/" },
    { name: "About Us", path: "/about" },
    { name: "Founder & Leadership", path: "/about/founder" },
  ],
  "/company/facts": [
    { name: "Home", path: "/" },
    { name: "About Us", path: "/about" },
    { name: "Company Facts & Verification", path: "/company/facts" },
  ],
  "/services": [
    { name: "Home", path: "/" },
    { name: "Services", path: "/services" },
  ],
  "/industries": [
    { name: "Home", path: "/" },
    { name: "Industries", path: "/industries" },
  ],
  "/products": [
    { name: "Home", path: "/" },
    { name: "Products", path: "/products" },
  ],
  "/products/facts": [
    { name: "Home", path: "/" },
    { name: "Products", path: "/products" },
    { name: "Product Facts & Technical Specs", path: "/products/facts" },
  ],
  "/healthcare": [
    { name: "Home", path: "/" },
    { name: "Products", path: "/products" },
    { name: "Health Care", path: "/healthcare" },
  ],
  "/logic": [
    { name: "Home", path: "/" },
    { name: "Products", path: "/products" },
    { name: "Logic Super Intelligence", path: "/logic" },
  ],
  "/pricing": [
    { name: "Home", path: "/" },
    { name: "Pricing & Investment", path: "/pricing" },
  ],
  "/packages": [
    { name: "Home", path: "/" },
    { name: "Packages & Retainers", path: "/packages" },
  ],
  "/work": [
    { name: "Home", path: "/" },
    { name: "Case Studies & Work", path: "/work" },
  ],
  "/blog": [
    { name: "Home", path: "/" },
    { name: "Engineering Blog", path: "/blog" },
  ],
  "/jobs": [
    { name: "Home", path: "/" },
    { name: "Careers", path: "/jobs" },
  ],
  "/book-consultation": [
    { name: "Home", path: "/" },
    { name: "Book Consultation", path: "/book-consultation" },
  ],
  "/checklist": [
    { name: "Home", path: "/" },
    { name: "50-Point Enterprise Deployment Checklist", path: "/checklist" },
  ],
  "/contact": [
    { name: "Home", path: "/" },
    { name: "Contact LIT", path: "/contact" },
  ],
  "/investors": [
    { name: "Home", path: "/" },
    { name: "Investors & Partners", path: "/investors" },
  ],
  "/architecture": [
    { name: "Home", path: "/" },
    { name: "Architecture & Systems Design", path: "/architecture" },
  ],
  "/docs/api": [
    { name: "Home", path: "/" },
    { name: "Documentation", path: "/docs/api" },
    { name: "API Reference", path: "/docs/api" },
  ],
  "/support": [
    { name: "Home", path: "/" },
    { name: "Support Center", path: "/support" },
  ],
  "/privacy": [
    { name: "Home", path: "/" },
    { name: "Privacy Policy", path: "/privacy" },
  ],
  "/security": [
    { name: "Home", path: "/" },
    { name: "Security Architecture & Controls", path: "/security" },
  ],
  "/terms": [
    { name: "Home", path: "/" },
    { name: "Terms of Service", path: "/terms" },
  ],
  "/refund-policy": [
    { name: "Home", path: "/" },
    { name: "Refund & Cancellation Policy", path: "/refund-policy" },
  ],
  "/accessibility": [
    { name: "Home", path: "/" },
    { name: "Accessibility Statement", path: "/accessibility" },
  ],
  "/cookie-policy": [
    { name: "Home", path: "/" },
    { name: "Cookie Policy", path: "/cookie-policy" },
  ],
  "/login": [
    { name: "Home", path: "/" },
    { name: "Client Portal Login", path: "/login" },
  ],
  "/reset-password": [
    { name: "Home", path: "/" },
    { name: "Account Recovery", path: "/reset-password" },
  ],
  "/client/dashboard": [
    { name: "Home", path: "/" },
    { name: "Client Workspace", path: "/client/dashboard" },
    { name: "Executive Dashboard", path: "/client/dashboard" },
  ],
  "/client/notifications": [
    { name: "Home", path: "/" },
    { name: "Client Workspace", path: "/client/dashboard" },
    { name: "Notifications", path: "/client/notifications" },
  ],
  "/client/invoices": [
    { name: "Home", path: "/" },
    { name: "Client Workspace", path: "/client/dashboard" },
    { name: "Invoices & Billing", path: "/client/invoices" },
  ],
  "/client/change-requests": [
    { name: "Home", path: "/" },
    { name: "Client Workspace", path: "/client/dashboard" },
    { name: "Change Requests (RFC)", path: "/client/change-requests" },
  ],
  "/client/documents": [
    { name: "Home", path: "/" },
    { name: "Client Workspace", path: "/client/dashboard" },
    { name: "Legal Documents & Contracts", path: "/client/documents" },
  ],
  "/client/meetings": [
    { name: "Home", path: "/" },
    { name: "Client Workspace", path: "/client/dashboard" },
    { name: "Consultation Bookings", path: "/client/meetings" },
  ],
  "/client/messages": [
    { name: "Home", path: "/" },
    { name: "Client Workspace", path: "/client/dashboard" },
    { name: "Project Messages", path: "/client/messages" },
  ],
  "/client/profile": [
    { name: "Home", path: "/" },
    { name: "Client Workspace", path: "/client/dashboard" },
    { name: "Organization Profile", path: "/client/profile" },
  ],
  "/client/projects": [
    { name: "Home", path: "/" },
    { name: "Client Workspace", path: "/client/dashboard" },
    { name: "Active Projects", path: "/client/projects" },
  ],
  "/client/actions": [
    { name: "Home", path: "/" },
    { name: "Client Workspace", path: "/client/dashboard" },
    { name: "Action Items & Approvals", path: "/client/actions" },
  ],
  "/client/support": [
    { name: "Home", path: "/" },
    { name: "Client Workspace", path: "/client/dashboard" },
    { name: "Support Tickets", path: "/client/support" },
  ],
};

// Populate known catalog routes dynamically
for (const svc of servicesData) {
  STATIC_REGISTRY[`/services/${svc.slug}`] = [
    { name: "Home", path: "/" },
    { name: "Services", path: "/services" },
    { name: svc.title, path: `/services/${svc.slug}` },
  ];
}

for (const ind of industriesData) {
  STATIC_REGISTRY[`/industries/${ind.slug}`] = [
    { name: "Home", path: "/" },
    { name: "Industries", path: "/industries" },
    { name: ind.title, path: `/industries/${ind.slug}` },
  ];
}

const SIMPLE_PAGES: Array<[string, string]> = [
  ["/partners", "Partners"],
  ["/maintenance/plans", "Maintenance Plans"],
  ["/services/website-repair", "Website Repair"],
  ["/services/website-repair/casino-links", "Casino Links on Websites"],
  ["/dpa", "Data Processing Addendum"],
  ["/acceptable-use", "Acceptable Use Policy"],
  ["/delivery-policy", "Service Delivery Policy"],
  ["/verify", "Verify Agreement"],
  ["/ai-transparency", "AI Transparency"],
  ["/data-retention", "Data Retention"],
];
for (const [path, name] of SIMPLE_PAGES) {
  STATIC_REGISTRY[path] ??= [{ name: "Home", path: "/" }, { name, path }];
}
STATIC_REGISTRY["/partners/csc-circle"] = [
  { name: "Home", path: "/" },
  { name: "Partners", path: "/partners" },
  { name: "CSC Circle", path: "/partners/csc-circle" },
];
// Product sections inside the company site.
const PRODUCT_SECTIONS: Array<{ root: string; name: string; pages: Array<[string, string]> }> = [
  {
    root: "/groundline",
    name: "Groundline",
    pages: [
      ["/groundline/features", "Features"],
      ["/groundline/how-it-works", "How It Works"],
      ["/groundline/workflow", "Workflow"],
      ["/groundline/about", "About Groundline"],
      ["/groundline/studio", "Studio"],
    ],
  },
  {
    root: "/logicvoice",
    name: "Logic Voice",
    pages: [
      ["/logicvoice/features", "Features"],
      ["/logicvoice/how-it-works", "How It Works"],
      ["/logicvoice/benefits", "Benefits"],
      ["/logicvoice/use-cases", "Use Cases"],
      ["/logicvoice/integrations", "Integrations"],
      ["/logicvoice/security", "Security"],
      ["/logicvoice/docs", "Docs"],
    ],
  },
];
for (const sec of PRODUCT_SECTIONS) {
  const base = [
    { name: "Home", path: "/" },
    { name: "Products", path: "/products" },
    { name: sec.name, path: sec.root },
  ];
  STATIC_REGISTRY[sec.root] = base;
  for (const [path, name] of sec.pages) STATIC_REGISTRY[path] = [...base, { name, path }];
}
for (const f of groundlineFeatures) {
  STATIC_REGISTRY[`/groundline/features/${f.slug}`] = [
    ...STATIC_REGISTRY["/groundline/features"],
    { name: f.title, path: `/groundline/features/${f.slug}` },
  ];
}

for (const role of OPEN_ROLES) {
  STATIC_REGISTRY[`/jobs/apply/${role.id}`] = [
    { name: "Home", path: "/" },
    { name: "Careers", path: "/jobs" },
    { name: role.title, path: `/jobs/apply/${role.id}` },
  ];
}

for (const prod of productsData) {
  if (PRODUCT_HOME_ROUTES[prod.slug]) continue;
  STATIC_REGISTRY[`/products/${prod.slug}`] = [
    { name: "Home", path: "/" },
    { name: "Products", path: "/products" },
    { name: prod.name, path: `/products/${prod.slug}` },
  ];
}

for (const pkg of packagesData) {
  STATIC_REGISTRY[`/packages/${pkg.slug}`] = [
    { name: "Home", path: "/" },
    { name: "Packages", path: "/packages" },
    { name: pkg.title, path: `/packages/${pkg.slug}` },
  ];
}

for (const proj of portfolioProjects) {
  STATIC_REGISTRY[`/work/${proj.slug}`] = [
    { name: "Home", path: "/" },
    { name: "Case Studies", path: "/work" },
    { name: proj.title, path: `/work/${proj.slug}` },
  ];
}

for (const post of blogPosts) {
  STATIC_REGISTRY[`/blog/${post.slug}`] = [
    { name: "Home", path: "/" },
    { name: "Engineering Blog", path: "/blog" },
    { name: post.title, path: `/blog/${post.slug}` },
  ];
}

/**
 * Returns hierarchical breadcrumb items for ANY given URL pathname.
 * If the route is registered, returns the official curated hierarchy.
 * Otherwise, dynamically derives a clean, human-readable breadcrumb trail.
 */
export function getBreadcrumbsForPath(rawPathname: string): BreadcrumbSegment[] {
  if (!rawPathname) return [{ name: "Home", path: "/" }];

  // Clean pathname (remove hash, query string, trailing slash)
  const pathname = rawPathname.split("?")[0].split("#")[0].replace(/\/+$/, "") || "/";

  if (STATIC_REGISTRY[pathname]) {
    return STATIC_REGISTRY[pathname];
  }

  // Fallback: Dynamically generate hierarchical trail from URL segments
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) {
    return [{ name: "Home", path: "/" }];
  }

  const trail: BreadcrumbSegment[] = [{ name: "Home", path: "/" }];
  let accumulatedPath = "";

  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i];
    accumulatedPath += `/${segment}`;

    // Check if intermediate path is known in static registry
    if (STATIC_REGISTRY[accumulatedPath]) {
      const match = STATIC_REGISTRY[accumulatedPath];
      const last = match[match.length - 1];
      trail.push(last);
    } else {
      const title = formatSegmentTitle(segment);
      trail.push({
        name: title || segment,
        path: accumulatedPath,
      });
    }
  }

  // Deduplicate consecutive identical paths if any
  const deduped: BreadcrumbSegment[] = [];
  const seenPaths = new Set<string>();
  for (const item of trail) {
    if (!seenPaths.has(item.path)) {
      seenPaths.add(item.path);
      deduped.push(item);
    }
  }

  return deduped;
}

/**
 * Generates the Google Search Console-compliant Schema.org BreadcrumbList JSON-LD object.
 */
/** Private areas never get breadcrumb data: they are not for search engines. */
const PRIVATE_PREFIXES = [
  "/admin", "/staff", "/client", "/profile", "/settings", "/logic", "/engagement", "/quotation", "/order", "/payment", "/pay",
  "/proposal", "/agreement", "/handover", "/onboard", "/enterprise-checklist", "/login",
  "/reset-password", "/auth", "/booking",
];

export function isBreadcrumbEligible(pathname: string): boolean {
  if (!pathname || pathname === "/") return false;
  if (pathname === "/logic") return true;
  // Individual support tickets are private; the /support page itself is public.
  if (pathname.startsWith("/support/")) return false;
  return !PRIVATE_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export function generateBreadcrumbJsonLd(pathname: string, siteUrl: string = COMPANY.websiteUrl) {
  const base = siteUrl.replace(/\/$/, "");
  const items = getBreadcrumbsForPath(pathname);

  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.path === "/" ? `${base}/` : (item.path.startsWith("http") ? item.path : `${base}${item.path}`),
    })),
  };
}
