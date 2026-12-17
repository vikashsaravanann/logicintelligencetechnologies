import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { env } from "@/config/env";
import { mintDesktopAuthTicket } from "@/lib/auth/desktop-tickets";

export const dynamic = "force-dynamic";

export async function POST() {
  const cookieStore = await cookies();
  const supabase = createRouteHandlerClient(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    { cookies: () => cookieStore as any },
    {
      supabaseUrl: env.NEXT_PUBLIC_SUPABASE_URL,
      supabaseKey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    },
  );

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.user || !session.access_token || !session.refresh_token) {
    return NextResponse.json({ error: "No authenticated browser session found" }, { status: 401 });
  }

  const provider = String(session.user.app_metadata?.provider || "oauth");
  const ticket = await mintDesktopAuthTicket({
    userId: session.user.id,
    provider,
    accessToken: session.access_token,
    refreshToken: session.refresh_token,
  });

  return NextResponse.json(
    { ticket },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
