import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs";
import { env } from "@/config/env";
import { clientIp, rateLimit } from "@/lib/ai/rate-limit";
import { isConfirmLinkType, isTokenHash } from "@/lib/auth/confirm-link";
import { safeNextPath } from "@/lib/auth/safe-next";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Uses the one-time code from an invitation email and signs the person in. */
export async function POST(req: NextRequest) {
  const to = (path: string) => NextResponse.redirect(new URL(path, req.url), 303);
  const origin = req.headers.get("origin");
  if (origin && origin !== "null" && new URL(origin).host !== req.headers.get("host")) return to("/auth/confirm?failed=1");
  if (!(await rateLimit(`auth-confirm:${clientIp(req)}`, 20, 10 * 60_000))) return to("/auth/confirm?failed=1");

  const form = await req.formData().catch(() => null);
  const token = form?.get("token_hash");
  const type = form?.get("type");
  if (!isTokenHash(token) || !isConfirmLinkType(type)) return to("/auth/confirm?failed=1");

  const cookieStore = await cookies();
  const supabase = createRouteHandlerClient(
    { cookies: () => cookieStore as never },
    { supabaseUrl: env.NEXT_PUBLIC_SUPABASE_URL, supabaseKey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY },
  );
  const { data, error } = await supabase.auth.verifyOtp({ token_hash: token, type });
  if (error || !data.session) return to("/auth/confirm?failed=1");
  return to(safeNextPath(String(form?.get("next") ?? ""), "/"));
}
