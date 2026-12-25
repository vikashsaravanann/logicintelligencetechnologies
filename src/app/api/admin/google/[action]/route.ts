import "server-only";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/require-admin";
import { isRouteCallerSuperAdmin } from "@/lib/auth/is-super-admin";
import { authUrl, disconnect, googleOAuthConfigured, saveConnection } from "@/lib/google/account";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const STATE_COOKIE = "lit_google_oauth_state";

function redirectUri(req: NextRequest): string {
  return `${req.nextUrl.origin}/api/admin/google/callback`;
}

function back(req: NextRequest, status: string): NextResponse {
  const res = NextResponse.redirect(new URL(`/admin/seo?google=${encodeURIComponent(status)}`, req.nextUrl.origin));
  res.cookies.delete(STATE_COOKIE);
  return res;
}

async function superAdmin(req: NextRequest) {
  const auth = await requireAdminApi(req);
  if (!auth.ok || auth.role === "system_agent") return null;
  return (await isRouteCallerSuperAdmin()) ? auth : null;
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  const auth = await superAdmin(req);
  if (!auth) return NextResponse.json({ error: "Only the super admin can connect Google." }, { status: 403 });

  if (action === "connect") {
    if (!googleOAuthConfigured()) return back(req, "not_configured");
    const state = randomBytes(24).toString("base64url");
    const res = NextResponse.redirect(authUrl(redirectUri(req), state));
    res.cookies.set(STATE_COOKIE, state, { httpOnly: true, secure: true, sameSite: "lax", path: "/api/admin/google", maxAge: 600 });
    return res;
  }

  if (action === "callback") {
    const state = req.nextUrl.searchParams.get("state") ?? "";
    const saved = req.cookies.get(STATE_COOKIE)?.value ?? "";
    const a = Buffer.from(state);
    const b = Buffer.from(saved);
    if (!saved || a.length !== b.length || !timingSafeEqual(a, b)) return back(req, "state_mismatch");
    if (req.nextUrl.searchParams.get("error")) return back(req, "cancelled");
    const code = req.nextUrl.searchParams.get("code");
    if (!code) return back(req, "no_code");
    try {
      await saveConnection(code, redirectUri(req), auth.userId ?? null);
      return back(req, "connected");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "failed";
      console.warn("[google-connect] callback failed:", msg);
      return back(req, msg === "no_refresh_token" ? "no_refresh_token" : "failed");
    }
  }

  return NextResponse.json({ error: "Not found" }, { status: 404 });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  const auth = await superAdmin(req);
  if (!auth) return NextResponse.json({ error: "Only the super admin can change the Google connection." }, { status: 403 });
  if (action === "disconnect") {
    try {
      await disconnect();
    } catch {
      return NextResponse.json({ error: "The Google account could not be disconnected. Please try again." }, { status: 503 });
    }
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "Not found" }, { status: 404 });
}
