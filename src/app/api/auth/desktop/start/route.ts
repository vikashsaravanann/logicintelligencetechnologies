import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { env } from "@/config/env";
import { isValidDesktopLoopbackPort, isValidDesktopState } from "@/lib/auth/desktop-ticket-utils";

export const dynamic = "force-dynamic";

export const DESKTOP_OAUTH_COOKIE = "lit_desktop_oauth";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const providerRaw = (url.searchParams.get("provider") || "").toLowerCase();
  const provider = providerRaw === "google" || providerRaw === "github" ? providerRaw : null;
  const portParam = url.searchParams.get("port");
  const port = portParam ? Number(portParam) : null;
  const state = url.searchParams.get("state");
  const client = url.searchParams.get("client") === "mobile" ? "mobile" : "desktop";

  if (!provider || !isValidDesktopState(state) || (port !== null && !isValidDesktopLoopbackPort(port))) {
    return NextResponse.redirect(new URL("/login?error=Invalid+desktop+auth+request", url.origin));
  }

  const cookieStore = await cookies();
  const supabase = createRouteHandlerClient(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    { cookies: () => cookieStore as any },
    {
      supabaseUrl: env.NEXT_PUBLIC_SUPABASE_URL,
      supabaseKey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    },
  );

  const handoffQuery = new URLSearchParams({ state, client });
  if (port) handoffQuery.set("port", String(port));
  const nextPath = `/auth/desktop-bridge?${handoffQuery.toString()}`;
  const redirectTo = `${url.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo,
      skipBrowserRedirect: true,
      queryParams: provider === "google" ? { prompt: "select_account" } : undefined,
    },
  });

  if (error || !data?.url) {
    return NextResponse.redirect(new URL("/login?error=Could+not+start+OAuth", url.origin));
  }

  const res = NextResponse.redirect(data.url);
  res.cookies.set(
    DESKTOP_OAUTH_COOKIE,
    JSON.stringify({ port: port ?? null, state, provider, client }),
    {
      httpOnly: true,
      sameSite: "lax",
      secure: url.protocol === "https:",
      path: "/",
      maxAge: 300,
    },
  );
  return res;
}
