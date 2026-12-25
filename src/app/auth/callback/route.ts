import { inBackground } from "@/lib/ops/background";
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { sendLoginNotification } from "@/lib/email/send-login-notification";
import { ensureWelcomeEmail } from "@/lib/email/send-welcome";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { env } from "@/config/env";

import { RETURN_COOKIE, resolveReturnPath } from "@/lib/auth/safe-next";
import { recordUserLoginEvent } from "@/lib/auth/login-history";
import { dispatchUserNotification } from "@/lib/notifications/dispatch";
import {
  isValidDesktopLoopbackPort,
  isValidDesktopState,
  mintDesktopAuthTicket,
} from "@/lib/auth/desktop-tickets";

const DESKTOP_OAUTH_COOKIE = "lit_desktop_oauth";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');
  const returnCookie = request.headers.get("cookie")?.match(new RegExp(`(?:^|;\\s*)${RETURN_COOKIE}=([^;]+)`))?.[1];
  const next = resolveReturnPath(requestUrl.searchParams.get("next"), returnCookie);

  if (code) {
    const cookieStore = await cookies();
    const supabase = createRouteHandlerClient(
      { cookies: () => cookieStore as any },
      {
        supabaseUrl: env.NEXT_PUBLIC_SUPABASE_URL,
        supabaseKey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      }
    );
    try {
      const { data: { session } } = await supabase.auth.exchangeCodeForSession(code);

      if (session?.user?.email) {
        // Security Hardened: Never auto-elevate role based on email domain or string.
        // Role is strictly managed through protected database governance.
        try {
          const { data: existingProfile } = await supabaseAdmin
            .from("profiles")
            .select("id")
            .eq("id", session.user.id)
            .maybeSingle();

          if (!existingProfile) {
            await supabaseAdmin.from("profiles").insert({
              id: session.user.id,
              email: session.user.email,
              role: "user",
              full_name:
                (session.user.user_metadata?.full_name as string | undefined) ||
                (session.user.user_metadata?.name as string | undefined) ||
                null,
              updated_at: new Date().toISOString(),
            });
          }
        } catch (profileErr) {
          console.error("[Auth Callback] Failed to ensure profile:", profileErr);
        }
        try {
          await ensureWelcomeEmail({
            userId: session.user.id,
            email: session.user.email,
            fullName:
              (session.user.user_metadata?.full_name as string | undefined) ||
              (session.user.user_metadata?.name as string | undefined) ||
              null,
            avatarUrl:
              (session.user.user_metadata?.avatar_url as string | undefined) ||
              (session.user.user_metadata?.picture as string | undefined) ||
              null,
          });
        } catch (welcomeErr) {
          console.error("[Email Error] Welcome email failed:", welcomeErr);
        }

        const emailResult = await sendLoginNotification(session.user.email, request.headers);
        if (!emailResult.success) {
          console.error("[Email Error] Login notification failed:", emailResult.message);
        }

        const providerName = String(session.user.app_metadata?.provider || "oauth").toLowerCase();
        await recordUserLoginEvent({
          userId: session.user.id,
          provider: providerName === "google" || providerName === "github" ? providerName : "oauth",
          userAgent: request.headers.get("user-agent"),
          ip: request.headers.get("x-forwarded-for") ?? request.headers.get("x-real-ip"),
          city: request.headers.get("x-vercel-ip-city"),
        }).catch(() => undefined);

        inBackground(() => dispatchUserNotification({
          userId: session.user.id,
          email: session.user.email,
          category: "security_alerts",
          title: "New sign-in detected",
          body: `Signed in via ${providerName} on ${new Date().toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata" })} IST.`,
          href: "/settings/login-history",
        }));

        // If OAuth started from Logic SI Desktop or Native Mobile App, mint single-use 60s ticket and hand back cleanly
        let desktopCookie: { port?: number | null; state?: string | null; client?: string | null } | null = null;
        try {
          const rawDesktop = cookieStore.get(DESKTOP_OAUTH_COOKIE)?.value;
          if (rawDesktop) {
            desktopCookie = JSON.parse(rawDesktop) as { port?: number | null; state?: string | null; client?: string | null };
          }
        } catch {
          desktopCookie = null;
        }

        const isDesktopNext = next.startsWith("/auth/desktop-bridge");
        if ((desktopCookie && isValidDesktopState(desktopCookie.state)) || isDesktopNext) {
          const ticket = await mintDesktopAuthTicket({
            userId: session.user.id,
            provider: providerName,
            accessToken: session.access_token,
            refreshToken: session.refresh_token,
          });
          const bridgeParams = new URLSearchParams({ ticket });
          const effectivePort = desktopCookie?.port;
          const effectiveState = desktopCookie?.state;
          const isMobileClient =
            desktopCookie?.client === "mobile" || next.includes("client=mobile");
          if (isValidDesktopState(effectiveState)) bridgeParams.set("state", effectiveState);

          if (isMobileClient) {
            const mobileRes = NextResponse.redirect(
              `logic-si://auth/callback?${bridgeParams.toString()}`,
            );
            mobileRes.cookies.delete(DESKTOP_OAUTH_COOKIE);
            return mobileRes;
          }

          if (isValidDesktopLoopbackPort(effectivePort)) bridgeParams.set("port", String(effectivePort));
          const handoffRes = NextResponse.redirect(
            new URL(`/auth/desktop-bridge?${bridgeParams.toString()}`, request.url),
          );
          handoffRes.cookies.delete(DESKTOP_OAUTH_COOKIE);
          return handoffRes;
        }

        const done = NextResponse.redirect(new URL(next, request.url));
        done.cookies.set(RETURN_COOKIE, "", { path: "/", maxAge: 0 });
        return done;
      }
    } catch (error: any) {
      console.error('Auth callback error:', error);
      return NextResponse.redirect(new URL('/login?error=Authentication%20failed', request.url));
    }
  }

  return NextResponse.redirect(new URL(next, request.url));
}
