import { createMiddlewareClient } from "@supabase/auth-helpers-nextjs";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { safeNextPath } from "@/lib/auth/safe-next";
import { isCompanyOnlyPath, isProtectedPath, isPublicPath } from "@/lib/routing/public-paths";
import { resolveCrossSectionRedirect, resolveSubdomainPath } from "@/lib/routing/subdomain-routing";

const BLOCKED_PROBE_RE = /^\/(?:\.env(?:\.|$)|\.git(?:\/|$)|wp-(?:admin|login\.php|content|includes)|xmlrpc\.php|phpmyadmin|pma|cgi-bin|adminer\.php)/i;

export async function proxy(req: NextRequest) {
  const crossSection = resolveCrossSectionRedirect(req.headers.get("host") ?? req.nextUrl.host, req.nextUrl.pathname);
  if (crossSection) return NextResponse.redirect(`${crossSection}${req.nextUrl.search}`, 308);
  const internalPath = resolveSubdomainPath(
    req.headers.get("host") ?? req.nextUrl.host,
    req.nextUrl.pathname,
  );
  const routedUrl = new URL(req.url);
  if (internalPath) routedUrl.pathname = internalPath;
  const res = internalPath ? NextResponse.rewrite(routedUrl) : NextResponse.next();
  const path = internalPath ?? req.nextUrl.pathname;
  const requested = `${path}${req.nextUrl.search}`;

  if (path === "/checklist.pdf" || BLOCKED_PROBE_RE.test(path)) {
    return new NextResponse("Not Found", { status: 404 });
  }

  // QStash routes enforce signed, URL-bound requests in their route handlers.
  if (path.startsWith("/api/jobs/") || path === "/monitoring") return res;

  if (isPublicPath(path)) {
    if (path === "/login" || path === "/reset-password") {
      try {
        const supabase = createMiddlewareClient({ req, res });
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user && !user.is_anonymous) {
          const nextParam = req.nextUrl.searchParams.get("next");
          const refParam = req.nextUrl.searchParams.get("ref");
          let dest = safeNextPath(nextParam, "") || safeNextPath(decodeURIComponent(req.cookies.get("lit_return_to")?.value || ""), "");
          if (!dest && refParam && /^[a-zA-Z0-9_-]+$/.test(refParam)) {
            dest = `/client/dashboard?ref=${encodeURIComponent(refParam)}`;
          }
          if (!dest) {
            // Admins go to the Admin Dashboard, employees to the Staff Workspace, clients to the start page
            try {
              const { data: profile } = await supabase
                .from("profiles")
                .select("role")
                .eq("id", user.id)
                .maybeSingle();
              const { data: ws } = await supabase
                .from("staff_workspaces")
                .select("id, status")
                .eq("owner_user_id", user.id)
                .maybeSingle();
              if (profile?.role === "super_admin") {
                dest = "/admin/command-center";
              } else if (
                ws &&
                (ws.status === "active" ||
                  ws.status === "initial_password_change_required" ||
                  ws.status === "pending_email_verification")
              ) {
                dest = "/staff/dashboard";
              } else {
                dest = "/";
              }
            } catch {
              dest = "/";
            }
          }
          return NextResponse.redirect(new URL(dest, req.url));
        }
      } catch {
        /* keep login reachable */
      }
    }
    return res;
  }

  // Token-secured client invitation and lifecycle pages (/proposal/[token], /enterprise-checklist/[token], /payment/[token], /onboarding/[token], /handover/[token])
  // are validated server-side by cryptographically secure bearer tokens without requiring a staff session.
  if (
    (path.startsWith("/proposal/") && path.length > "/proposal/".length) ||
    (path.startsWith("/enterprise-checklist/") && path.length > "/enterprise-checklist/".length) ||
    (path.startsWith("/payment/") && path.length > "/payment/".length) ||
    (path.startsWith("/onboarding/") && path.length > "/onboarding/".length) ||
    (path.startsWith("/handover/") && path.length > "/handover/".length)
  ) {
    return res;
  }

  // Not a signed-in area: unknown paths fall through to the 404 page.
  if (!isProtectedPath(path)) return res;

  // Super Admin area: anyone who is not an active super admin gets a plain 404,
  // so the route's existence is never revealed (no login redirect, no notice).
  if (isCompanyOnlyPath(path)) {
    const notFound = () => NextResponse.rewrite(new URL("/__not-found", req.url), { status: 404 });
    try {
      const supabase = createMiddlewareClient({ req, res });
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || user.is_anonymous || !user.email_confirmed_at) return notFound();
      const { data: profile, error } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
      if (error || profile?.role !== "super_admin") return notFound();
      return res;
    } catch {
      return notFound();
    }
  }

  try {
    const supabase = createMiddlewareClient({ req, res });
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user || user.is_anonymous || !user.email_confirmed_at) {
      const loginUrl = new URL("/login", req.url);
      loginUrl.searchParams.set("next", safeNextPath(requested, path));
      // Signed in but unconfirmed: say so, otherwise /login (which sees the
      // session) sends the browser straight back here in a loop.
      if (user && !user.is_anonymous) loginUrl.searchParams.set("reason", "confirm-email");
      return NextResponse.redirect(loginUrl);
    }

  } catch {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("next", safeNextPath(requested, path));
    return NextResponse.redirect(loginUrl);
  }

  return res;
}

/**
 * Where the proxy runs. Every run costs Vercel Active CPU (Hobby includes 4 h a month), so it
 * runs only where it does work:
 * - section subdomains (docs., api., console., …): every page, because each one is rewritten;
 * - www and deployment URLs: sign-in, signed-in areas, probes and unknown paths. Cached
 *   marketing pages, /api (route handlers check auth themselves) and metadata files skip it.
 * tests/unit/proxy-matcher.test.ts keeps the skip list in step with PUBLIC_MARKETING_PREFIXES.
 */
export const config = {
  matcher: [
    {
      source: "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map|txt|xml|woff2?)$).*)",
      has: [{ type: "host", value: "(?:api|console|docs|ai|status|groundline|logic|logicvoice)\\.logicintelligencetechnologies\\.in" }],
    },
    {
      source:
        "/((?!_next/static|_next/image|favicon.ico|api/|$|(?:acceptable-use|ai-transparency|data-retention|groundline|logicvoice|delivery-policy|about|accessibility|architecture|blog|book-consultation|booking|checklist|contact|cookie-policy|docs|downloads|dpa|enterprise-checklist|healthcare|industries|investors|jobs|maintenance|newsletter|order|packages|partners|pay|privacy|products|proposal|refund-policy|services|status|share|support|terms|verify|work|agreement|company|handover|onboard|onboarding|payment|pricing|quotation|security|unsubscribe|sitemap|robots|manifest|icon|apple-icon|opengraph-image|twitter-image)(?:/|$)|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map|txt|xml|woff2?)$).*)",
      missing: [{ type: "host", value: "(?:api|console|docs|ai|status|groundline|logic|logicvoice)\\.logicintelligencetechnologies\\.in" }],
    },
  ],
};
