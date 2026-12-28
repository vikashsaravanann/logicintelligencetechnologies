/**
 * Routes reachable without signing in.
 * Only the homepage and essential auth / static asset routes are public.
 */
export const PUBLIC_MARKETING_PREFIXES: readonly string[] = [
  // (marketing) route group
  "/acceptable-use",
  "/ai-transparency",
  "/data-retention",
  // product sections at the site root
  "/groundline",
  "/logicvoice",
  "/delivery-policy",
  "/about",
  "/accessibility",
  "/architecture",
  "/blog",
  "/book-consultation",
  "/booking",
  "/checklist",
  "/contact",
  "/cookie-policy",
  "/docs",
  "/downloads",
  "/dpa",
  "/enterprise-checklist",
  "/healthcare",
  "/industries",
  "/investors",
  "/jobs",
  "/maintenance",
  "/newsletter",
  "/packages",
  "/partners",
  "/pay",
  "/privacy",
  "/products",
  "/proposal",
  "/refund-policy",
  "/services",
  "/status",
  // read-only chats shared with "Share in one tap" (noindex; revocable)
  "/share",
  "/support",
  "/terms",
  "/verify",
  "/work",

  // Public & lifecycle pages that live outside the (marketing) group
  "/agreement",
  "/company",
  "/handover",
  "/onboard",
  "/onboarding",
  // the customer's own page for a repair, a meeting or a payment: the secret link is the key (noindex)
  "/order",
  "/payment",
  "/pricing",
  "/quotation",
  "/security",
];

export function isPublicPath(path: string): boolean {
  const p = path.split("?")[0];
  if (p === "/") return true;
  if (p === "/login" || p.startsWith("/login/")) return true;
  if (p === "/client/login" || p.startsWith("/client/login/")) return true;
  // The button in a project email. The page shows only a name and signs nobody in by itself.
  if (p === "/client/enter") return true;
  if (p === "/reset-password" || p.startsWith("/reset-password/")) return true;
  if (p.startsWith("/auth/")) return true;
  if (p.startsWith("/api/")) return true;
  if (p === "/unsubscribe" || p.startsWith("/unsubscribe/")) return true;
  if (p.startsWith("/_next/")) return true;
  if (p.startsWith("/assets/")) return true;
  if (p.startsWith("/images/")) return true;
  if (p === "/favicon" || p.startsWith("/favicon")) return true;
  if (p === "/install.sh" || p === "/install.ps1") return true;
  if (p.startsWith("/icon")) return true;
  if (p.startsWith("/apple-")) return true;
  if (p.startsWith("/sitemap")) return true;
  if (p.startsWith("/robots")) return true;
  if (p.startsWith("/manifest")) return true;

  const normalized = normalizePath(p);
  if (normalized === null) return false;
  if (normalized === "/logic" || normalized === "/console" || normalized === "/console/contact-sales") return true;
  return PUBLIC_MARKETING_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(prefix + "/")
  );
}

/**
 * Signed-in areas. Requests here without a session are redirected to /login.
 * Paths that are neither public nor protected match no route, so the
 * middleware lets them through and Next renders the 404 page instead of
 * sending a mistyped URL to /login. The route-classification test fails if a
 * page exists that is in neither list, so a new private page cannot ship
 * unprotected.
 */
export const PROTECTED_PREFIXES: readonly string[] = [
  // Administrative and internal areas
  "/admin",
  "/staff",
  "/client",
  "/dashboard",
  "/profile",
  "/settings",
  "/oauth",
  "/logic",
  // Logic Console billing (wallet top-ups)
  "/console/billing",
];

/** Decoded, slash-collapsed, lower-cased path; null when the encoding is malformed. */
function normalizePath(path: string): string | null {
  try {
    return decodeURIComponent(path).replace(/\/{2,}/g, "/").toLowerCase();
  } catch {
    return null;
  }
}

function matchesPrefix(path: string, prefixes: readonly string[]): boolean {
  const normalized = normalizePath(path);
  if (normalized === null) return true; // malformed encoding: fail closed
  return prefixes.some((p) => normalized === p || normalized.startsWith(p + "/"));
}

export function isProtectedPath(path: string): boolean {
  const normalized = normalizePath(path.split("?")[0]);
  if (normalized === "/logic" || normalized === "/client/enter") return false;
  if (normalized === "/client/login" || normalized?.startsWith("/client/login/")) {
    return false;
  }
  return matchesPrefix(path, PROTECTED_PREFIXES);
}

/** Internal areas restricted to company accounts (in addition to signing in). */
export const COMPANY_ONLY_PREFIXES: readonly string[] = ["/admin", "/dashboard"];

export function isCompanyOnlyPath(path: string): boolean {
  return matchesPrefix(path, COMPANY_ONLY_PREFIXES);
}
