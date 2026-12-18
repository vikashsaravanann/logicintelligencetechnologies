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
