import { NextResponse } from "next/server";
import { z } from "zod";
import { consumeDesktopAuthTicket } from "@/lib/auth/desktop-tickets";
import { recordUserLoginEvent } from "@/lib/auth/login-history";
import { db } from "@/lib/logic/server";

export const dynamic = "force-dynamic";

const Body = z.object({
  ticket: z.string().min(24).max(200),
});

export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid handoff ticket" }, { status: 400 });
  }

  const payload = await consumeDesktopAuthTicket(parsed.data.ticket);
  if (!payload) {
    return NextResponse.json({ error: "Sign-in ticket expired or already used. Please try again." }, { status: 401 });
  }

  const [{ data: profile }, { data: authUser }] = await Promise.all([
    db.from("profiles").select("full_name, email").eq("id", payload.userId).maybeSingle(),
    db.auth.admin.getUserById(payload.userId),
  ]);

  const user = authUser?.user;
  const email = (profile as { email?: string } | null)?.email || user?.email || "";
  const fullName =
    (profile as { full_name?: string } | null)?.full_name ||
    (user?.user_metadata?.full_name as string | undefined) ||
    (user?.user_metadata?.name as string | undefined) ||
    email.split("@")[0] ||
    "there";

  await recordUserLoginEvent({
    userId: payload.userId,
    provider: payload.provider === "google" || payload.provider === "github" ? payload.provider : "oauth",
    userAgent: `Logic SI Desktop App (${request.headers.get("user-agent") || "Tauri"})`,
    ip: request.headers.get("x-forwarded-for") ?? request.headers.get("x-real-ip"),
    city: request.headers.get("x-vercel-ip-city"),
  }).catch(() => undefined);

  return NextResponse.json(
    {
      access_token: payload.accessToken,
      refresh_token: payload.refreshToken,
      user: {
        id: payload.userId,
        email,
        full_name: fullName,
      },
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
