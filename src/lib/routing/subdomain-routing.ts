const DOMAIN = "logicintelligencetechnologies.in";

const SUBDOMAIN_ROUTES: Readonly<Record<string, string>> = {
  api: "/api",
  console: "/console",
  docs: "/docs",
  ai: "/logic",
  status: "/status",
  groundline: "/groundline",
  logic: "/logic",
  logicvoice: "/logicvoice",
};

const STATIC_EXTENSION_RE =
  /\.(?:avif|css|eot|gif|ico|jpe?g|js|json|map|otf|pdf|png|svg|ttf|txt|webp|woff2?|xml)$/i;

function isUnrewritablePath(pathname: string): boolean {
  return (
    pathname === "/_next" ||
    pathname.startsWith("/_next/") ||
    pathname === "/api" ||
    pathname.startsWith("/api/") ||
    pathname === "/auth" ||
    pathname.startsWith("/auth/") ||
    pathname === "/login" ||
    pathname.startsWith("/login/") ||
    pathname === "/client/login" ||
    pathname.startsWith("/client/login/") ||
    pathname === "/reset-password" ||
    pathname.startsWith("/reset-password/") ||
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml" ||
    pathname === "/favicon.ico" ||
    STATIC_EXTENSION_RE.test(pathname)
  );
}

export function resolveSubdomainPath(hostHeader: string | null, pathname: string): string | null {
  if (!hostHeader || isUnrewritablePath(pathname)) return null;

  const normalizedHost = hostHeader.trim().toLowerCase();
  if (!/^[a-z0-9.-]+(?::\d{1,5})?$/.test(normalizedHost)) return null;
  const hostname = normalizedHost.replace(/:\d+$/, "").replace(/\.$/, "");

  const suffix = `.${DOMAIN}`;
  if (!hostname.endsWith(suffix)) return null;

  const subdomain = hostname.slice(0, -suffix.length);
  const targetPrefix = SUBDOMAIN_ROUTES[subdomain];
  if (!targetPrefix) return null;

  if (subdomain === "api") {
    if (pathname === "/" || pathname === "/v1") return "/api/v1";
    if (pathname.startsWith("/v1/")) return `/api${pathname}`;
    return null;
  }

  if (pathname === targetPrefix || pathname.startsWith(`${targetPrefix}/`)) return null;
  return pathname === "/" ? targetPrefix : `${targetPrefix}${pathname}`;
}

/** The subdomain that owns each top-level section path. */
const SECTION_OWNER: Readonly<Record<string, string>> = {
  "/console": "console",
  "/docs": "docs",
  "/logic": "logic",
  "/status": "status",
  "/groundline": "groundline",
  "/logicvoice": "logicvoice",
};

/** Main-site pages (served on www) that sections link to. */
const WWW_PAGES = new Set([
  "about", "acceptable-use", "accessibility", "admin", "agreement", "ai-transparency", "architecture", "blog",
  "book-consultation", "booking", "checklist", "client", "company", "contact", "cookie-policy", "data-retention",
  "delivery-policy", "downloads", "dpa", "engagement", "enterprise-checklist", "handover", "healthcare", "industries",
  "investors", "jobs", "maintenance", "onboard", "packages", "partners", "pay", "payment", "pricing", "privacy",
  "products", "proposal", "quotation", "refund-policy", "security", "services", "settings", "share", "staff",
  "support", "terms", "unsubscribe", "verify", "work",
]);

/** Sub-pages a section has with the same name as a main-site page or another section. */
const SECTION_LOCAL: Readonly<Record<string, ReadonlySet<string>>> = {
  "/docs": new Set(["pricing"]),
  "/groundline": new Set(["about"]),
  "/logicvoice": new Set(["docs", "security"]),
};

/**
 * On a section subdomain a root-relative link to another section or a main-site
 * page (for example "/docs" or "/pricing" clicked on console.…) would be
 * rewritten to "/console/docs" and 404. Send it to the host that serves it.
 */
export function resolveCrossSectionRedirect(hostHeader: string | null, pathname: string): string | null {
  if (!hostHeader) return null;
  const hostname = hostHeader.trim().toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "");
  const suffix = `.${DOMAIN}`;
  if (!hostname.endsWith(suffix)) return null;
  const subdomain = hostname.slice(0, -suffix.length);
  const ownPrefix = SUBDOMAIN_ROUTES[subdomain];
  if (!ownPrefix || subdomain === "api") return null;
  const segment = pathname.split("/")[1] ?? "";
  const firstSegment = `/${segment}`;
  if (firstSegment === ownPrefix || SECTION_LOCAL[ownPrefix]?.has(segment)) return null;
  const owner = SECTION_OWNER[firstSegment];
  if (owner) return `https://${owner}${suffix}${pathname}`;
  if (WWW_PAGES.has(segment)) return `https://www${suffix}${pathname}`;
  return null;
}
