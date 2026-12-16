import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs";
import { env } from "@/config/env";
import { db, getSignedInUser } from "@/lib/logic/server";
import { detectOsAndDevice } from "@/lib/auth/login-history";

export const runtime = "nodejs";
const noStore = { "Cache-Control": "private, no-store" };

export async function GET(request: Request) {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const { data } = await db
    .from("user_login_history")
    .select("id, provider, os_name, device_label, masked_ip, city, is_desktop, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(30);

  const cur = detectOsAndDevice(request.headers.get("user-agent"));
  return NextResponse.json(
    {
      history: data ?? [],
      currentDevice: cur.deviceLabel,
      providers: Array.isArray((user as { app_metadata?: { providers?: string[] } }).app_metadata?.providers)
        ? (user as { app_metadata?: { providers?: string[] } }).app_metadata?.providers
        : [],
    },
    { headers: noStore },
  );
}

export async function POST(request: Request) {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { action?: string } | null;
  if (body?.action !== "signout_others") {
    return NextResponse.json({ error: "Invalid action" }, { status: 422 });
  }

  const cookieStore = await cookies();
  const supabase = createRouteHandlerClient(
    { cookies: () => cookieStore as never },
    { supabaseUrl: env.NEXT_PUBLIC_SUPABASE_URL, supabaseKey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY },
  );
  const { error } = await supabase.auth.signOut({ scope: "others" });
  if (error) {
    return NextResponse.json({ error: "Could not sign out other sessions right now." }, { status: 500 });
  }
  return NextResponse.json({ ok: true }, { headers: noStore });
}
