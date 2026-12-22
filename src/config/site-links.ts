/**
 * The only website links Logic Super Intelligence may give people.
 * Every entry is a real page in src/app (a unit test fails if one disappears).
 * Replies are passed through fixSiteLinks() so a wrong path such as /career
 * becomes /jobs, and an unknown path becomes the home page — never a 404.
 */

export const SITE_ORIGIN = "https://www.logicintelligencetechnologies.in";

/** Public top-level pages people can be sent to. */
export const PUBLIC_PAGES = [
  "/",
  "/about",
  "/services",
  "/packages",
  "/pricing",
  "/products",
  "/healthcare",
  "/industries",
  "/work",
  "/blog",
  "/jobs",
  "/contact",
  "/support",
  "/book-consultation",
  "/partners",
  "/investors",
  "/company/facts",
  "/security",
  "/verify",
  "/downloads",
  "/docs",
  "/logic",
  "/console",
  "/groundline",
  "/logicvoice",
  "/status",
  "/privacy",
  "/terms",
  "/refund-policy",
  "/delivery-policy",
  "/cookie-policy",
  "/data-retention",
  "/acceptable-use",
  "/accessibility",
  "/ai-transparency",
  "/dpa",
  "/login",
] as const;

/** Wrong paths the model tends to invent, mapped to the real page. */
export const PATH_ALIASES: Readonly<Record<string, string>> = {
  "/career": "/jobs",
  "/docs/concepts": "/docs",
  "/careers": "/jobs",
  "/job": "/jobs",
  "/hiring": "/jobs",
  "/internship": "/jobs",
  "/internships": "/jobs",
  "/about-us": "/about",
  "/aboutus": "/about",
  "/contact-us": "/contact",
  "/contactus": "/contact",
  "/book": "/book-consultation",
  "/booking": "/book-consultation",
  "/consultation": "/book-consultation",
  "/book-a-consultation": "/book-consultation",
  "/service": "/services",
  "/product": "/products",
  "/blogs": "/blog",
  "/plans": "/pricing",
  "/price": "/pricing",
  "/prices": "/pricing",
  "/package": "/packages",
  "/privacy-policy": "/privacy",
  "/terms-and-conditions": "/terms",
  "/terms-of-service": "/terms",
  "/refund": "/refund-policy",
  "/refunds": "/refund-policy",
  "/help": "/support",
  "/portfolio": "/work",
  "/projects": "/work",
  "/health-care": "/healthcare",
  "/verify-agreement": "/verify",
  "/signup": "/login",
  "/sign-up": "/login",
  "/register": "/login",
};

/** Subdomains that really exist; anything else is sent to the main site. */
export const SITE_SUBDOMAINS = ["www", "api", "console", "docs", "ai", "logic", "status", "groundline", "logicvoice"] as const;

/** The real company address (Udyam-registered office). */
export const COMPANY_ADDRESS = "Eachanari, Coimbatore, Tamil Nadu 641021, India";

const TOP = new Set<string>(PUBLIC_PAGES);

/** Deeper pages are allowed only under sections that have them. */
const HAS_CHILDREN = new Set(["/services", "/products", "/blog", "/docs", "/jobs", "/industries", "/work", "/packages", "/logic", "/console", "/healthcare", "/groundline", "/logicvoice"]);

/** Return the real path for a site path (aliases fixed, unknown → "/"). */
export function canonicalPath(rawPath: string): string {
  const [pathOnly, rest = ""] = rawPath.split(/(?=[?#])/);
  let path = (pathOnly || "/").replace(/\/{2,}/g, "/").toLowerCase();
  if (path.length > 1) path = path.replace(/\/+$/, "");
  if (!path.startsWith("/")) path = `/${path}`;
  if (PATH_ALIASES[path]) return PATH_ALIASES[path]; // exact multi-part alias, e.g. /docs/concepts
  const first = `/${path.split("/")[1] ?? ""}`;
  const aliasedFirst = PATH_ALIASES[first];
  if (aliasedFirst) return aliasedFirst; // drop invented children of a wrong section
  if (path === "/" || TOP.has(path)) return path + rest;
  if (TOP.has(first) && HAS_CHILDREN.has(first)) return path + rest;
  if (TOP.has(first)) return first;
  return "/";
}

const SITE_URL = /(?<![@\w.\/-])(?:https?:\/\/)?((?:[a-z0-9-]+\.)?)logicintelligencetechnologies\.in(\/[^\s<>()"'`\]]*)?/gi;

/**
 * Rewrite every logicintelligencetechnologies.in link in a reply so it points
 * at a real page. Trailing punctuation is kept outside the link.
 */
export function fixSiteLinks(text: string): string {
  return text.replace(SITE_URL, (_m, sub: string, rawPath: string | undefined) => {
    let path = rawPath ?? "";
    let tail = "";
    const trail = path.match(/[.,;:!?*]+$/);
    if (trail) {
      tail = trail[0];
      path = path.slice(0, -tail.length);
    }
    const subName = (sub || "").replace(/\.$/, "").toLowerCase();
    const known = !subName || (SITE_SUBDOMAINS as readonly string[]).includes(subName);
    const host = known && subName && subName !== "www" ? `https://${subName}.logicintelligencetechnologies.in` : SITE_ORIGIN;
    if (host !== SITE_ORIGIN) return `${host}${path}${tail}`;
    const fixed = path ? canonicalPath(path) : "";
    return `${SITE_ORIGIN}${fixed === "/" ? "" : fixed}${tail}`;
  });
}

/** One line for system prompts: the pages the model may link to. */
export function siteLinksPromptLine(): string {
  return `OFFICIAL LINKS (use ONLY these, never invent a path; careers/jobs/internships = ${SITE_ORIGIN}/jobs; office address = ${COMPANY_ADDRESS}): ${PUBLIC_PAGES.filter((p) => p !== "/login").map((p) => `${SITE_ORIGIN}${p === "/" ? "" : p}`).join(", ")}`;
}

/** Permanent redirects for PATH_ALIASES, so a person typing /career lands on /jobs (used by next.config.ts). */
export function aliasRedirects(): Array<{ source: string; destination: string; permanent: true }> {
  return Object.entries(PATH_ALIASES).map(([source, destination]) => ({ source, destination, permanent: true }));
}
