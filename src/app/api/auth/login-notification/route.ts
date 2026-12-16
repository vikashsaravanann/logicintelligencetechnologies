import { NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { sendLoginNotification } from "@/lib/email/send-login-notification";
import { env } from "@/config/env";
import { limitByIp } from "@/lib/security/rate-limit-response";
import { log, requestId } from "@/lib/ops/log";
import { recordUserLoginEvent } from "@/lib/auth/login-history";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  const limited = await limitByIp(request, "auth:login-notify", 15);
  if (limited) return limited;
  try {
    const cookieStore = await cookies();
    const supabase = createRouteHandlerClient(
      { cookies: () => cookieStore as any },
      { supabaseUrl: env.NEXT_PUBLIC_SUPABASE_URL, supabaseKey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY }
    );
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let body: any = {};
    try { body = await request.json(); } catch {}

    const emailResult = await sendLoginNotification(session.user.email, request.headers, body);
    await recordUserLoginEvent({
      userId: session.user.id,
      provider: String(body?.provider || session.user.app_metadata?.provider || "email_otp"),
      userAgent: request.headers.get("user-agent"),
      ip: request.headers.get("x-forwarded-for") ?? request.headers.get("x-real-ip"),
      city: request.headers.get("x-vercel-ip-city"),
    }).catch(() => undefined);
    
    if (!emailResult.success) {
      log("error", "auth.login_notification_failed", { request_id: requestId(request), user_id: session.user.id, detail: emailResult.message });
      return NextResponse.json({ error: "Failed to send email" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    log("error", "auth.login_notification_error", { request_id: requestId(request), error: err });
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
